export const DEFAULT_FRAGMENT_SHADER = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2 uResolution;
uniform vec3 uCameraPosition;
uniform vec3 uCameraForward;
uniform vec3 uCameraRight;
uniform vec3 uCameraUp;
uniform float uCameraFov;
uniform int uObjectCount;
uniform int uObjectKinds[8]; // 0 = sphere, 1 = box
uniform vec3 uObjectPositions[8];
uniform vec3 uObjectScales[8];
uniform vec3 uObjectColors[8];
uniform int uLightCount;
uniform vec3 uLightPositions[4];
uniform vec3 uLightColors[4];
uniform float uLightIntensities[4];

struct Hit {
  float distance;
  vec3 normal;
  vec3 color;
};

float hitSphere(vec3 origin, vec3 direction, vec3 center, float radius) {
  vec3 toOrigin = origin - center;
  float b = dot(toOrigin, direction);
  float c = dot(toOrigin, toOrigin) - radius * radius;
  float discriminant = b * b - c;
  if (discriminant < 0.0) return -1.0;
  float nearHit = -b - sqrt(discriminant);
  return nearHit > 0.001 ? nearHit : -1.0;
}

float hitBox(vec3 origin, vec3 direction, vec3 center, vec3 halfSize) {
  vec3 inverseDirection = 1.0 / direction;
  vec3 t0 = (center - halfSize - origin) * inverseDirection;
  vec3 t1 = (center + halfSize - origin) * inverseDirection;
  vec3 nearPlane = min(t0, t1);
  vec3 farPlane = max(t0, t1);
  float nearHit = max(max(nearPlane.x, nearPlane.y), nearPlane.z);
  float farHit = min(min(farPlane.x, farPlane.y), farPlane.z);
  return nearHit > 0.001 && nearHit <= farHit ? nearHit : -1.0;
}

vec3 boxNormal(vec3 point, vec3 center, vec3 halfSize) {
  vec3 local = (point - center) / halfSize;
  vec3 axis = abs(local);
  if (axis.x > axis.y && axis.x > axis.z) return vec3(sign(local.x), 0.0, 0.0);
  if (axis.y > axis.z) return vec3(0.0, sign(local.y), 0.0);
  return vec3(0.0, 0.0, sign(local.z));
}

Hit traceScene(vec3 origin, vec3 direction) {
  Hit closest = Hit(1000.0, vec3(0.0), vec3(0.0));

  for (int index = 0; index < 8; index++) {
    if (index >= uObjectCount) break;
    float distanceToObject = -1.0;
    vec3 normal = vec3(0.0);

    if (uObjectKinds[index] == 0) {
      float radius = uObjectScales[index].x;
      distanceToObject = hitSphere(origin, direction, uObjectPositions[index], radius);
      if (distanceToObject > 0.0) {
        vec3 hitPoint = origin + direction * distanceToObject;
        normal = normalize(hitPoint - uObjectPositions[index]);
      }
    } else {
      vec3 halfSize = uObjectScales[index] * 0.5;
      distanceToObject = hitBox(origin, direction, uObjectPositions[index], halfSize);
      if (distanceToObject > 0.0) {
        vec3 hitPoint = origin + direction * distanceToObject;
        normal = boxNormal(hitPoint, uObjectPositions[index], halfSize);
      }
    }

    if (distanceToObject > 0.0 && distanceToObject < closest.distance) {
      closest = Hit(distanceToObject, normal, uObjectColors[index]);
    }
  }

  // The floor is an infinite plane at y = 0.
  float floorDistance = -origin.y / direction.y;
  if (floorDistance > 0.001 && floorDistance < closest.distance) {
    vec3 floorPoint = origin + direction * floorDistance;
    float checker = mod(floor(floorPoint.x) + floor(floorPoint.z), 2.0);
    vec3 floorColor = mix(vec3(0.12), vec3(0.18), checker);
    closest = Hit(floorDistance, vec3(0.0, 1.0, 0.0), floorColor);
  }

  return closest;
}

void main() {
  vec2 pixel = (gl_FragCoord.xy * 2.0 - uResolution) / uResolution.y;
  float fovScale = tan(radians(uCameraFov) * 0.5);
  vec3 rayDirection = normalize(
    uCameraForward + pixel.x * fovScale * uCameraRight + pixel.y * fovScale * uCameraUp
  );

  Hit hit = traceScene(uCameraPosition, rayDirection);
  vec3 color;

  if (hit.distance < 999.0) {
    vec3 hitPoint = uCameraPosition + rayDirection * hit.distance;
    color = hit.color * 0.12; // A small ambient term keeps shadows readable.

    for (int index = 0; index < 4; index++) {
      if (index >= uLightCount) break;
      vec3 toLight = uLightPositions[index] - hitPoint;
      float lightDistance = length(toLight);
      vec3 lightDirection = toLight / lightDistance;
      float diffuse = max(dot(hit.normal, lightDirection), 0.0);
      float attenuation = uLightIntensities[index] / (1.0 + 0.14 * lightDistance * lightDistance);
      color += hit.color * uLightColors[index] * diffuse * attenuation;
    }
  } else {
    float sky = 0.5 + 0.5 * rayDirection.y;
    color = mix(vec3(0.045, 0.052, 0.07), vec3(0.16, 0.20, 0.27), sky);
  }

  // A small gamma correction makes the result look natural on screen.
  color = pow(color, vec3(1.0 / 2.2));
  fragColor = vec4(color, 1.0);
}
`
