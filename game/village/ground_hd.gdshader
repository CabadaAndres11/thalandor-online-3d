shader_type spatial;
// Blends three code-generated HD textures (grass, dirt, cobble) with a splat mask of the village.

uniform sampler2D grass_t : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dirt_t : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D cobble_t : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D grass_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dirt_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D cobble_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D splat : filter_linear;
uniform vec2 map_size = vec2(96.0, 96.0);

varying vec3 wp;

void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 uv = wp.xz * 0.45;
	vec4 s = texture(splat, wp.xz / map_size);
	// cobbles break up at the edges: use the cobble height (albedo luma) to sharpen the blend
	vec3 cb = texture(cobble_t, uv * 0.9).rgb;
	float road = smoothstep(0.35, 0.65, s.g + (dot(cb, vec3(0.33)) - 0.5) * 0.8);
	float dirt = smoothstep(0.3, 0.7, s.r + (texture(dirt_t, uv * 0.3).r - 0.45) * 0.6);
	vec3 col = mix(texture(grass_t, uv * 0.8).rgb, texture(dirt_t, uv).rgb, dirt);
	col = mix(col, cb, road);
	vec3 nm = mix(texture(grass_n, uv * 0.8).rgb, texture(dirt_n, uv).rgb, dirt);
	nm = mix(nm, texture(cobble_n, uv * 0.9).rgb, road);
	ALBEDO = col;
	NORMAL_MAP = nm;
	NORMAL_MAP_DEPTH = 1.4;
	ROUGHNESS = mix(0.95, 0.75, road);
}
