class_name QuestTracker
extends VBoxContainer
## The quests in the HUD (Plan 8.2), under the minimap: up to MAX boxes (Plan 9.1), the
## tracked quest first, then the other active ones; each with its name, the step and the
## objective counts. Hidden when no quest is active.

const MAX := 3

var _boxes: Array[PanelContainer] = []
var _labels: Array = [] # per box: [name, step, lines]
## The first box's name (tests).
var _name: Label


func _init() -> void:
	visible = false
	mouse_filter = MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(240, 0)
	add_theme_constant_override("separation", 6)
	for i in MAX:
		var panel := PanelContainer.new()
		panel.mouse_filter = MOUSE_FILTER_IGNORE
		var s := HoloTheme.panel_style(8)
		s.bg_color.a = 0.55
		panel.add_theme_stylebox_override("panel", s)
		var box := VBoxContainer.new()
		box.add_theme_constant_override("separation", 2)
		panel.add_child(box)
		var name := Label.new()
		name.add_theme_font_size_override("font_size", 19 if i == 0 else 17)
		box.add_child(name)
		var step := Label.new()
		step.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		step.custom_minimum_size = Vector2(224, 0)
		step.add_theme_font_size_override("font_size", 16 if i == 0 else 15)
		box.add_child(step)
		var lines := Label.new()
		lines.add_theme_font_size_override("font_size", 16 if i == 0 else 15)
		box.add_child(lines)
		add_child(panel)
		_boxes.append(panel)
		_labels.append([name, step, lines])
	_name = _labels[0][0]


## The quests shown, in order (at most MAX): the story always on top (Plan 9.1), then the
## side quests; within each, the tracked one first.
static func shown(log: QuestLog, quests: QuestDB) -> Array:
	var ids: Array = []
	for id: String in log.active:
		if not quests.quest(id).is_empty():
			ids.append(id)
	var rank := func(id: String) -> int:
		return {"story": 0, "arc": 2, "side": 4}[QuestText.kind_of(quests, id)] + (0 if id == log.tracked else 1)
	ids.sort_custom(func(a: String, b: String) -> bool: return rank.call(a) < rank.call(b))
	return ids.slice(0, MAX)


func refresh(log: QuestLog, quests: QuestDB, bag: Inventory) -> void:
	var ids := shown(log, quests)
	visible = not ids.is_empty()
	for i in MAX:
		_boxes[i].visible = i < ids.size()
		if i >= ids.size():
			continue
		var id: String = ids[i]
		var l: Array = _labels[i]
		(l[0] as Label).text = tr(str(quests.quest(id).name))
		(l[0] as Label).add_theme_color_override("font_color", Color("#ffd27a") if QuestText.kind_of(quests, id) == "story" else QuestText.color_of(quests, id)) # Plan 9
		(l[1] as Label).text = QuestText.step_text(log, quests, id)
		(l[2] as Label).text = "\n".join(QuestText.objective_lines(log, quests, id, bag))


func text() -> String:
	var out: Array = []
	for i in MAX:
		if _boxes[i].visible:
			for l: Label in _labels[i]:
				out.append(l.text)
	return "\n".join(out)
