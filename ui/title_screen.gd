class_name TitleScreen
extends Control
## Title screen (Plan 7): the logo over the black sun altar scene (MenuScene, behind the
## UI), the game buttons in the bottom-left corner (Plan HD-0: one save, so New game, Continue
## when there is a save, and Join a group), settings, credits and quit icons in the top-right one
## and the version in the bottom-right. No background of its own: the scene shows.

signal new_game_requested()
signal continue_requested()
signal join_requested()
signal quit_requested()
signal options_requested()
signal credits_requested()

const MARGIN := 40
const ICON_SIZE := 48
const ICONS := "res://assets/icons/ui/"

var new_button: Button
var continue_button: Button
var join_button: Button
var quit_button: Button
var options_button: Button
var credits_button: Button
var logo: TextureRect
var version_label: Label


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE # the scene behind takes no input, but nothing here blocks it either

	logo = TextureRect.new()
	logo.texture = load("res://assets/brand/logo.png")
	logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.tooltip_text = tr("GAME_TITLE")
	logo.set_anchors_preset(PRESET_CENTER_TOP)
	logo.offset_left = -330
	logo.offset_right = 330
	logo.offset_top = 56
	logo.offset_bottom = 56 + 220
	add_child(logo)

	var games := VBoxContainer.new()
	games.name = "Games"
	games.add_theme_constant_override("separation", 12)
	games.alignment = BoxContainer.ALIGNMENT_END
	games.set_anchors_preset(PRESET_BOTTOM_LEFT)
	games.offset_left = MARGIN
	games.offset_right = MARGIN + 300
	games.offset_top = -MARGIN - 3 * 64 - 2 * 12
	games.offset_bottom = -MARGIN
	add_child(games)
	continue_button = _game_button(games, "Continue", "BTN_CONTINUE", continue_requested.emit)
	StoneTheme.primary_button(continue_button)
	new_button = _game_button(games, "NewGame", "BTN_NEW_GAME", new_game_requested.emit)
	join_button = _game_button(games, "Join", "BTN_JOIN_GROUP", join_requested.emit)
	continue_button.visible = false

	var icons := HBoxContainer.new()
	icons.add_theme_constant_override("separation", 10)
	icons.set_anchors_preset(PRESET_TOP_RIGHT)
	icons.offset_left = -MARGIN - 3 * (ICON_SIZE + 12) - 20
	icons.offset_right = -MARGIN + 10
	icons.offset_top = MARGIN - 16
	icons.offset_bottom = MARGIN - 16 + ICON_SIZE + 12
	icons.alignment = BoxContainer.ALIGNMENT_END
	add_child(icons)
	options_button = _icon(icons, "Options", "ui_gear", "MENU_OPTIONS", options_requested.emit)
	credits_button = _icon(icons, "Credits", "ui_star", "MENU_CREDITS", credits_requested.emit)
	quit_button = _icon(icons, "Quit", "ui_exit", "BTN_QUIT", quit_requested.emit)

	version_label = Label.new()
	version_label.text = tr("VERSION_LABEL") % GameSession.game_version()
	version_label.modulate = Color(1, 1, 1, 0.6)
	version_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	version_label.set_anchors_preset(PRESET_BOTTOM_RIGHT)
	version_label.offset_left = -MARGIN - 300
	version_label.offset_right = -MARGIN
	version_label.offset_top = -MARGIN - 34
	version_label.offset_bottom = -MARGIN
	add_child(version_label)
	MenuFx.decorate(continue_button, MenuFx.CALL)
	MenuFx.decorate_tree(self)


## Shows Continue (and makes it the call to action) only when there is a save.
func set_has_save(on: bool) -> void:
	continue_button.visible = on


func _game_button(parent: Control, node_name: String, key: String, handler: Callable) -> Button:
	var b := Button.new()
	b.name = node_name
	b.text = tr(key)
	b.custom_minimum_size = Vector2(300, 64)
	b.pressed.connect(handler)
	parent.add_child(b)
	return b


func _icon(parent: Control, node_name: String, icon: String, tip: String, handler: Callable) -> Button:
	var b := Button.new()
	b.name = node_name
	b.icon = load(ICONS + icon + ".png")
	b.expand_icon = true
	b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.custom_minimum_size = Vector2(ICON_SIZE + 12, ICON_SIZE + 12)
	b.tooltip_text = tr(tip)
	b.pressed.connect(handler)
	parent.add_child(b)
	return b
