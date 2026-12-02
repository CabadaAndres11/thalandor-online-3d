class_name ItemSlot
extends PanelContainer
## One item square: the item's icon with a border in its rarity color, the stack count,
## red when broken, on a red background when the viewer cannot equip it. Right click reports `right_clicked`; hovering shows ItemTooltip.

signal right_clicked()
## Plan 9.3: a left click (the bag picks the slot for drop and destroy).
signal left_clicked()
## The upgrade mark: a green arrow on gear better than what is worn there (or for an empty slot).
const UPGRADE_COLOR := Color("#5ee07a")
const SELECTED_BORDER := Color("#ffffff")

const SIZE := 48.0
## Background of an item the viewer cannot equip (another class's, or above their level).
const UNUSABLE_BG := Color(0.55, 0.08, 0.08, 0.55)
## Quest items (Plan 8.2) wear a gold border.
const QUEST_BORDER := Color("#e0b84a")

var item: Item
## For the tooltip: who looks at it and what they wear in that slot.
var class_id: String = ""
var level: int = 1
var worn: Item
## Plan 9.3: a second worn item to weigh (a weapon in the off hand; null when it is empty).
var worn_alt: Item
## Only bag slots mark upgrades (not the character window's worn gear).
var mark_upgrades: bool = false
var _icon: TextureRect
var _count: Label
var _hint: Label
var _empty_icon: TextureRect
var _mark: Label
var _selected: bool = false
## Set: this slot shows a worn two-handed weapon from the main hand, faded (the off hand).
var ghost: Item


func _init(hint: String = "") -> void:
	custom_minimum_size = Vector2(SIZE, SIZE)
	mouse_filter = MOUSE_FILTER_STOP
	add_theme_stylebox_override("panel", HoloTheme.box_style())
	_hint = Label.new()
	_hint.text = hint
	_hint.modulate = Color(1, 1, 1, 0.35)
	_hint.add_theme_font_size_override("font_size", 11)
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	add_child(_hint)
	_empty_icon = TextureRect.new() # Plan 9.3: an empty equipment slot shows a faded icon of its kind
	_empty_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_empty_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_empty_icon.mouse_filter = MOUSE_FILTER_IGNORE
	_empty_icon.modulate = Color(1, 1, 1, 0.22)
	add_child(_empty_icon)
	_icon = TextureRect.new()
	_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_icon.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_icon)
	_count = Label.new()
	_count.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_count.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	_count.add_theme_font_size_override("font_size", 13)
	_count.add_theme_constant_override("outline_size", 4)
	_count.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(_count)
	_mark = Label.new()
	_mark.text = "▲"
	_mark.add_theme_color_override("font_color", UPGRADE_COLOR)
	_mark.add_theme_font_size_override("font_size", 14)
	_mark.add_theme_constant_override("outline_size", 4)
	_mark.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	_mark.mouse_filter = MOUSE_FILTER_IGNORE
	_mark.visible = false
	add_child(_mark)


## The faded icon an empty equipment slot shows (the first base of that kind of slot).
func set_empty_kind(slot_id: String) -> void:
	var want := "ring" if slot_id.begins_with("ring") else slot_id
	var db := ItemDB.load_default()
	for b: String in db.base_ids() if db.has_method("base_ids") else []:
		var sl := str(db.base(b).get("slot", ""))
		if sl == want or (want == "main" and sl == "weapon") or (want == "offhand" and sl in ["offhand", "shield"]):
			_empty_icon.texture = ItemIcons.icon(b)
			break
	_hint.visible = _empty_icon.texture == null and item == null


func set_item(it: Item) -> void:
	item = it
	_hint.visible = it == null and _empty_icon.texture == null and ghost == null
	_empty_icon.visible = it == null and ghost == null
	_icon.texture = ItemIcons.icon(it.base_id) if it != null else (ItemIcons.icon(ghost.base_id) if ghost != null else null)
	_icon.modulate = Color(1, 1, 1, 0.4) if it == null and ghost != null else Color.WHITE
	_count.text = str(it.count) if it != null and it.count > 1 else ""
	var style := HoloTheme.box_style()
	if it != null:
		style.border_color = QUEST_BORDER if ItemDB.load_default().is_quest(it.base_id) else ItemIcons.rarity_color(it.rarity)
		style.set_border_width_all(2)
		if unusable():
			style.bg_color = UNUSABLE_BG
		_icon.modulate = Color(1, 0.45, 0.45) if it.durability <= 0 and not ItemDB.load_default().is_consumable(it.base_id) else Color.WHITE
	if _selected:
		style.border_color = SELECTED_BORDER
		style.set_border_width_all(3)
	add_theme_stylebox_override("panel", style)
	_mark.visible = upgrade()
	tooltip_text = " " if it != null else _hint.text


func set_selected(on: bool) -> void:
	if on != _selected:
		_selected = on
		set_item(item)


## True when this bag item would be an upgrade for the viewer: gear they can wear, for a slot
## they leave empty, or with more in its stats than what they wear there.
func upgrade() -> bool:
	var db := ItemDB.load_default()
	if not mark_upgrades or item == null or class_id == "" or unusable() or db.is_consumable(item.base_id) or db.is_quest(item.base_id):
		return false
	if str(db.base(item.base_id).get("slot", "")) in ["", "material", "junk"]:
		return false
	if worn == null:
		return true
	var weakest := _score(worn, db)
	if worn_alt != null:
		weakest = minf(weakest, _score(worn_alt, db))
	return _score(item, db) > weakest + 0.001


static func _score(it: Item, db: ItemDB) -> float:
	var t := 0.0
	for v: Variant in ItemTooltip.stats_of(it, db).values():
		t += float(v)
	return t


## True when the viewer (class_id, level) could not equip this item; never for potions,
## nor when no viewer class is set.
func unusable() -> bool:
	var db := ItemDB.load_default()
	if item == null or class_id == "" or db.is_consumable(item.base_id) or db.is_quest(item.base_id):
		return false
	return not db.can_use(class_id, item.base_id) or item.level > level


func border_color() -> Color:
	var sb := get_theme_stylebox("panel") as StyleBoxFlat
	return sb.border_color if sb != null else Color.TRANSPARENT


func count_text() -> String:
	return _count.text


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_RIGHT:
		right_clicked.emit()
		accept_event()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		left_clicked.emit()


func _make_custom_tooltip(_for_text: String) -> Object:
	var shown := item if item != null else ghost
	if shown == null:
		return null
	return ItemTooltip.build(shown, class_id, level, worn, ItemDB.load_default())
