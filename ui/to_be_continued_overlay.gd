class_name ToBeContinuedOverlay
extends Control
## Plan HD-0: «Continuará…» over the whole screen when the story playable so far ends (the eve's
## fiesta), or as a notice when a finished save is loaded. Any key or click closes it.

## leaving: true when it was the end of the story (the game goes back to the title).
signal closed(leaving: bool)

var _leaving: bool = false
var _label: Label


func _init() -> void:
	set_anchors_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_STOP
	visible = false
	var bg := ColorRect.new()
	bg.color = Color(0, 0, 0, 0.85)
	bg.set_anchors_preset(PRESET_FULL_RECT)
	bg.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(bg)
	_label = Label.new()
	_label.set_anchors_preset(PRESET_FULL_RECT)
	_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_label.add_theme_font_size_override("font_size", 56)
	_label.add_theme_color_override("font_color", Color("#ffd27a"))
	_label.text = "UI_TO_BE_CONTINUED"
	add_child(_label)


## leaving: the end of the story (back to the title on close) or only a notice.
func show_end(leaving: bool) -> void:
	_leaving = leaving
	visible = true


func is_leaving() -> bool:
	return _leaving


func text() -> String:
	return tr(_label.text)


func close() -> void:
	if not visible:
		return
	visible = false
	closed.emit(_leaving)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and (event as InputEventMouseButton).pressed:
		accept_event()
		close()


func _unhandled_input(event: InputEvent) -> void:
	if visible and event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo:
		get_viewport().set_input_as_handled()
		close()
