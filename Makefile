UUID := classic-app-switcher-native@leleya-X
BUILD_DIR := build
STAGE_DIR := $(BUILD_DIR)/stage
EXTENSION_ZIP := $(BUILD_DIR)/$(UUID).shell-extension.zip

PACK_FILES := \
	metadata.json \
	extension.js \
	prefs.js \
	stylesheet.css \
	indicator.js \
	switcherMenu.js \
	contextMenu.js \
	eventHandlers.js \
	windowManager.js \
	menuUtils.js \
	resources.gresource \
	settings \
	locale \
	schemas \
	LICENSE \
	CREDITS \
	CHANGELOG.md \
	README.md

.PHONY: all schemas resources pack install clean

all: pack

schemas:
	glib-compile-schemas schemas

resources:
	glib-compile-resources resources/resources.gresource.xml \
		--sourcedir=resources --target=resources.gresource

pack: schemas resources
	rm -rf $(BUILD_DIR)
	mkdir -p $(STAGE_DIR)
	cp -a $(PACK_FILES) $(STAGE_DIR)/
	# extensions.gnome.org builds the schema itself; do not ship the binary.
	rm -f $(STAGE_DIR)/schemas/gschemas.compiled
	python3 tools/package.py $(STAGE_DIR) $(EXTENSION_ZIP)

install: schemas resources
	mkdir -p $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	rm -rf $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	mkdir -p $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	cp -a $(PACK_FILES) $(HOME)/.local/share/gnome-shell/extensions/$(UUID)/

clean:
	rm -rf $(BUILD_DIR)
	rm -f schemas/gschemas.compiled
