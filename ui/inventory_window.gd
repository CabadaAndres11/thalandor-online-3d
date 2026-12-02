class_name InventoryWindow
extends Control
## Inventory (I): the bag's slots (5 × 6, more only if old saves needed them) and the gold,
## docked on the right so the character and merchant windows fit beside it. Right click
## equips or drinks (`item_action`); at the merchant it sells instead (`sell_requested`).

signal item_action(action: String, args: Array)
signal sell_requested(index: int)
## Asks the host to sort the bag (Plan 8.1.1).
var sort_button: Button
## Plan 9.3: left click picks a bag slot; these drop it on the ground or destroy it (the
## second asks again before it destroys).
var drop_button: Button
var destroy_button: Button
var selected: int = -1
var _destroy_armed: bool = false
## The item card beside the bag (Plan 9.3), for the picked item.
var detail: ItemDetailPanel
var _class_id: String = ""
var _level: int = 1

const COLUMNS := 5
const MARGIN := 24.0

## True while the merchant's sell tab is open: right click sells.
var sell_mode: bool = false
var _panel: PanelContainer
var _grid: GridContainer
var _gold: Label
var _slots: Array = []
var _inv: Inventory


func _init() -> void:
	visible = false
	mouse_filter = MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_panel = PanelContainer.new()
	_panel.add_theme_stylebox_override("panel", HoloTheme.panel_style(14))
	_panel.mouse_filter = MOUSE_FILTER_STOP
	HoloTheme.add_shine(_panel)
	add_child(_panel)
	detail = ItemDetailPanel.new()
	add_child(detail)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 8)
	_panel.add_child(box)
	box.add_child(HoloTheme.title(tr("INV_TITLE"), 24))
	box.add_child(HoloTheme.divider())
	_grid = GridContainer.new()
	_grid.columns = COLUMNS
	_grid.add_theme_constant_override("h_separation", 4)
	_grid.add_theme_constant_override("v_separation", 4)
	box.add_child(_grid)
	box.add_child(HoloTheme.divider())
	_gold = Label.new()
	_gold.add_theme_color_override("font_color", HoloTheme.ACCENT)
	sort_button = Button.new()
	sort_button.text = tr("BTN_SORT")
	sort_button.focus_mode = Control.FOCUS_NONE
	sort_button.pressed.connect(func() -> void: item_action.emit("sort", []))
	var row := HBoxContainer.new()
	row.add_child(_gold)
	_gold.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(sort_button)
	box.add_child(row)
	var acts := HBoxContainer.new()
	drop_button = Button.new()
	drop_button.text = tr("BTN_DROP")
	drop_button.focus_mode = Control.FOCUS_NONE
	drop_button.pressed.connect(_drop_selected)
	destroy_button = Button.new()
	destroy_button.text = tr("BTN_DESTROY")
	destroy_button.focus_mode = Control.FOCUS_NONE
	destroy_button.pressed.connect(_destroy_selected)
	for b: Button in [drop_button, destroy_button]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		acts.add_child(b)
	box.add_child(acts)
	var hint := Label.new()
	hint.text = tr("INV_HINT")
	hint.add_theme_font_size_override("font_size", 13)
	hint.modulate = Color(1, 1, 1, 0.7)
	box.add_child(hint)


## Fills the window with the player's inventory and opens it.
func show_for(inv: Inventory, class_id: String, level: int) -> void:
	_inv = inv
	_class_id = class_id
	_level = level
	while _slots.size() < inv.bag.size():
		var slot := ItemSlot.new()
		slot.right_clicked.connect(right_click.bind(_slots.size()))
		slot.left_clicked.connect(select.bind(_slots.size()))
		_grid.add_child(slot)
		_slots.append(slot)
	while _slots.size() > inv.bag.size():
		var s: Node = _slots.pop_back()
		_grid.remove_child(s)
		s.queue_free()
	var db := ItemDB.load_default()
	for i in _slots.size():
		var slot: ItemSlot = _slots[i]
		var it: Item = inv.bag[i]
		slot.class_id = class_id
		slot.level = level
		slot.worn = _worn_for(it, inv, db)
		# An empty off hand is no reason to mark (it stays empty under a two-hander, or by choice).
		slot.mark_upgrades = not (it != null and str(db.base(it.base_id).get("slot", "")) == "offhand" and slot.worn == null)
		# A weapon is weighed against both hands; an empty off hand does not count.
		var off: Item = inv.equipment.get("offhand")
		var is_weapon := it != null and str(db.base(it.base_id).get("slot", "")) == "main"
		slot.worn_alt = off if is_weapon and off != null and str(db.base(off.base_id).get("slot", "")) == "main" else null
		slot.set_item(it)
	_gold.text = tr("INV_GOLD") % inv.gold
	if selected >= inv.bag.size() or (selected >= 0 and inv.bag[selected] == null):
		selected = -1
	_refresh_actions()
	visible = true
	_place()


## What is worn where `it` would go (for the comparison in its tooltip).
static func _worn_for(it: Item, inv: Inventory, db: ItemDB) -> Item:
	if it == null:
		return null
	var slot := str(db.base(it.base_id).get("slot", ""))
	if slot == "ring":
		slot = "ring_1"
	return inv.equipment.get(slot)


func _place() -> void:
	var size := _panel.get_combined_minimum_size()
	_panel.size = size
	var view := get_viewport_rect().size if is_inside_tree() else Vector2(1280, 720)
	_panel.position = Vector2(view.x - size.x - MARGIN, (view.y - size.y) / 2.0)
	if detail != null and detail.visible: # the card opens to the left of the bag, level with its top
		var ds := detail.get_combined_minimum_size()
		detail.size = ds
		detail.position = Vector2(_panel.position.x - ds.x - 10.0, _panel.position.y)


func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED and visible:
		_place()


## Space other windows leave free on the right while this one is open.
func reserved_width() -> float:
	return _panel.get_combined_minimum_size().x + MARGIN * 2.0


func right_click(index: int) -> void:
	if _inv == null or index < 0 or index >= _inv.bag.size() or _inv.bag[index] == null:
		return
	if ItemDB.load_default().is_quest((_inv.bag[index] as Item).base_id):
		return # quest items stay in the bag until their quest takes them
	if sell_mode:
		sell_requested.emit(index)
		return
	var it: Item = _inv.bag[index]
	item_action.emit("use" if ItemDB.load_default().is_consumable(it.base_id) else "equip", [index])


## Picks a bag slot for the drop and destroy buttons (clicking it again lets it go).
func select(index: int) -> void:
	selected = -1 if selected == index else index
	_destroy_armed = false
	_refresh_actions()


func _refresh_actions() -> void:
	var it: Item = _inv.bag[selected] if _inv != null and selected >= 0 and selected < _inv.bag.size() else null
	var usable := it != null and not ItemDB.load_default().is_quest(it.base_id)
	drop_button.disabled = not usable
	destroy_button.disabled = not usable
	destroy_button.text = tr("BTN_DESTROY_SURE") if _destroy_armed else tr("BTN_DESTROY")
	for i in _slots.size():
		(_slots[i] as ItemSlot).set_selected(i == selected)
	if detail != null:
		detail.show_item(it, _class_id, _level, _worn_for(it, _inv, ItemDB.load_default()) if it != null else null)
		_place()


func _drop_selected() -> void:
	if not drop_button.disabled:
		item_action.emit("drop", [selected])
		selected = -1
		_refresh_actions()


func _destroy_selected() -> void:
	if destroy_button.disabled:
		return
	if not _destroy_armed:
		_destroy_armed = true # one more press to be sure
		_refresh_actions()
		return
	item_action.emit("destroy", [selected])
	selected = -1
	_destroy_armed = false
	_refresh_actions()


# --- Readable state (tests) ---

func slot_count() -> int:
	return _slots.size()


func slot_count_text(i: int) -> String:
	return (_slots[i] as ItemSlot).count_text()


func gold_text() -> String:
	return _gold.text


func panel_rect() -> Rect2:
	return _panel.get_global_rect()
