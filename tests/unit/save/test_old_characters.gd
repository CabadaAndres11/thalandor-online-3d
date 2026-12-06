extends GutTest
## Saves from before the 3D village (Plan HD-0): deleted at start (no migration), with whatever
## an older version set aside in antiguos/. Never loaded or imported.

const DIR := "user://test_old_chars"

var store: CharacterStore


func before_each() -> void:
	_clear(DIR.path_join(CharacterStore.OLD_DIR))
	_clear(DIR)
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DIR))
	store = CharacterStore.new(DIR)


func after_each() -> void:
	_clear(DIR.path_join(CharacterStore.OLD_DIR))
	_clear(DIR)


func _clear(dir: String) -> void:
	var abs := ProjectSettings.globalize_path(dir)
	if not DirAccess.dir_exists_absolute(abs):
		return
	for f in DirAccess.get_files_at(abs):
		DirAccess.remove_absolute(abs.path_join(f))
	DirAccess.remove_absolute(abs)


func _old(id: String, version := 6) -> String:
	var path := DIR.path_join(id + ".json")
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify({"version": version, "id": id, "name": "Viejo" + id, "class_id": "warrior"}))
	f.close()
	return path


func test_version_is_9() -> void:
	assert_eq(CharacterData.VERSION, 9)
	assert_eq(CharacterData.MIN_VERSION, 9, "Plan HD-0: older saves are deleted")


func test_purge_deletes_old_saves() -> void:
	var c := store.create("Nueva", "villager", {})
	_old("aaaa1111", 8)
	var old_dir := DIR.path_join(CharacterStore.OLD_DIR)
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(old_dir))
	var f := FileAccess.open(old_dir.path_join("bbbb2222.json"), FileAccess.WRITE)
	f.store_string("{}")
	f.close()
	assert_eq(store.purge_old(), 2)
	assert_false(FileAccess.file_exists(DIR.path_join("aaaa1111.json")))
	assert_false(DirAccess.dir_exists_absolute(ProjectSettings.globalize_path(old_dir)))
	assert_true(FileAccess.file_exists(DIR.path_join(c.id + ".json")), "a version 9 save stays")


func test_load_all_never_sees_old_saves() -> void:
	_old("aaaa1111")
	assert_eq(store.load_all().size(), 0)
	assert_eq(store.skipped_files, [] as Array[String], "deleted, not reported as damaged")


func test_the_one_is_the_single_save() -> void:
	assert_null(store.the_one())
	var c := store.create("Protagonista", "villager", {})
	assert_eq(store.the_one().id, c.id)


func test_import_old_refused() -> void:
	var path := _old("bbbb2222")
	var copy := "user://test_old_import.json"
	DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(copy))
	assert_null(store.import_from(copy))
	assert_eq(store.last_error, "ERR_OLD_CHARACTER")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(copy))
