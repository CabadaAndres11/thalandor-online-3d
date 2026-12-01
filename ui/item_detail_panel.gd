class_name ItemDetailPanel
extends PanelContainer
## The item card (Plan 9.3): a small window that opens beside the inventory when a bag item
## is picked, with more than the tooltip says: «its name» in its rarity colour, the grade, its
## main power in large, a line of flavour for its kind, its properties as a list, and what it
## needs (level, class). Quest items and potions show their own text.

const ORNAMENT := "✦"
const WIDTH := 300.0

var _box: VBoxContainer
var item: Item


func _init() -> void:
	visible = false
	mouse_filter = MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(WIDTH, 0)
	var style := HoloTheme.panel_style(16)
	style.set_border_width_all(3)
	style.border_color = HoloTheme.ACCENT
	add_theme_stylebox_override("panel", style)
	HoloTheme.add_shine(self)
	_box = VBoxContainer.new()
	_box.add_theme_constant_override("separation", 6)
	add_child(_box)


## Fills the card for `it` (null hides it). `worn`: what is worn where it would go.
func show_item(it: Item, class_id: String, level: int, worn: Item) -> void:
	item = it
	for c: Node in _box.get_children():
		_box.remove_child(c)
		c.queue_free()
	visible = it != null
	if it == null:
		return
	for row: Array in rows(it, class_id, level, worn, ItemDB.load_default()):
		if row[0] == "-":
			_box.add_child(HoloTheme.divider())
			continue
		var l := Label.new()
		l.text = row[0]
		l.add_theme_color_override("font_color", row[1])
		l.add_theme_font_size_override("font_size", int(row[2]))
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size = Vector2(WIDTH - 36, 0)
		if row.size() > 3 and row[3]:
			l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_box.add_child(l)


## [text, colour, font size, centred?] rows ("-" a divider): what the card shows.
static func rows(it: Item, class_id: String, level: int, worn: Item, db: ItemDB) -> Array:
	var b := db.base(it.base_id)
	var name: String = _t(str(b.get("name", it.base_id)))
	var out: Array = [["%s «%s» %s" % [ORNAMENT, name, ORNAMENT], ItemIcons.rarity_color(it.rarity), 20, true]]
	if db.is_quest(it.base_id) or db.is_consumable(it.base_id):
		for l: Array in ItemTooltip.lines(it, class_id, level, worn, db).slice(1):
			out.append([l[0], l[1], 15])
		return out
	out.append([_t("CARD_GRADE") % _t("RARITY_" + it.rarity.to_upper()), ItemIcons.rarity_color(it.rarity), 16])
	var kind := str(b.get("kind", ""))
	var hands := (" · " + _t("ITEM_TWO_HANDS")) if db.hands(it.base_id) == 2 else ""
	out.append(["%s · %s%s" % [_t("EQUIP_" + str(b.get("slot", "")).to_upper()), _t("KIND_" + kind.to_upper()), hands], ItemTooltip.DIM, 14])
	var stats := ItemTooltip.stats_of(it, db)
	var main := ""
	for k: String in ["attack_power_add", "spell_power_add", "armor_add"]:
		if stats.has(k):
			main = k
			break
	if main != "":
		out.append([ItemTooltip._describe(main, stats[main]), HoloTheme.TEXT, 22])
	var flavour: String = _t("CARD_FLAVOUR_" + kind.to_upper())
	if not flavour.begins_with("CARD_FLAVOUR_"):
		out.append([flavour, Color(1, 1, 1, 0.8), 14])
	out.append(["-"])
	for k: String in stats:
		if k != main:
			out.append(["* " + ItemTooltip._describe(k, stats[k]), HoloTheme.TEXT, 15])
	out.append(["* " + _t("ITEM_DURABILITY") % it.durability, ItemTooltip.WORSE if it.durability <= 0 else ItemTooltip.DIM, 14])
	out.append(["-"])
	out.append([_t("CARD_REQUIRES") % it.level, ItemTooltip.WORSE if it.level > level else HoloTheme.TEXT, 15])
	if not db.can_use(class_id, it.base_id):
		out.append([_t("ITEM_CLASS_CANNOT"), ItemTooltip.WORSE, 15])
	out.append([_t("ITEM_SELL") % Merchant.sell_price(it, db), ItemTooltip.DIM, 14])
	if worn != null and worn != it:
		out.append(["-"])
		var cmp := ItemTooltip.lines(it, class_id, level, worn, db)
		var start := -1
		for i in cmp.size():
			if cmp[i][0] == _t("ITEM_COMPARE"):
				start = i
		if start >= 0:
			for l: Array in cmp.slice(start):
				out.append([l[0], l[1], 14])
	return out


static func _t(k: String) -> String:
	return TranslationServer.translate(k)
