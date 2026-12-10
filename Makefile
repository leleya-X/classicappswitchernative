UUID := classic-app-switcher@mr-pixel-dev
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

.PHONY: all schemas pack install clean

all: pack

schemas:
	glib-compile-schemas schemas

pack: schemas
	rm -rf $(BUILD_DIR)
	mkdir -p $(STAGE_DIR)
	cp -a $(PACK_FILES) $(STAGE_DIR)/
	python3 tools/package.py $(STAGE_DIR) $(EXTENSION_ZIP)

install: schemas
	mkdir -p $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	rm -rf $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	mkdir -p $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
	cp -a $(PACK_FILES) $(HOME)/.local/share/gnome-shell/extensions/$(UUID)/

clean:
	rm -rf $(BUILD_DIR)
	rm -f schemas/gschemas.compiled
