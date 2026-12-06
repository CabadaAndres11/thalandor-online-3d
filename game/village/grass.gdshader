shader_type spatial;
render_mode cull_disabled;
// Grass clumps of the nature pack drawn in MultiMesh chunks: a green from the root to a sunny tip
// that matches the ground, lit like the ground (normals up), swaying in the wind towards the tips.

uniform vec3 base : source_color = vec3(0.2, 0.38, 0.08);
uniform vec3 tip : source_color = vec3(0.62, 0.78, 0.26);
uniform float tip_height = 1.3;  // model height of the blade tips
uniform float sway = 0.12;

varying float h;
varying float tone;

void vertex() {
	h = clamp(VERTEX.y / tip_height, 0.0, 1.0);
	vec3 root = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	tone = fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453);
	float wind = sin(TIME * 1.6 + root.x * 0.35 + root.z * 0.22) * 0.7 + sin(TIME * 3.3 + root.x * 0.9 - root.z * 0.6) * 0.3;
	VERTEX.x += wind * sway * h * h;
	VERTEX.z += wind * sway * 0.4 * h * h;
	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	ALBEDO = mix(base, tip, h) * mix(0.85, 1.1, tone);
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);  // both faces lit as the ground
	ROUGHNESS = 1.0;
	SPECULAR = 0.1;
}
