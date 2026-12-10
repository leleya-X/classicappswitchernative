'use strict';

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk';

import {gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export class PanelPage extends Adw.PreferencesPage {
    static {
        GObject.registerClass(
            {GTypeName: 'ClassicAppSwitcherPanelPage'},
            this
        );
    }

    constructor(settings) {
        super({
            title: _('Panel'),
            icon_name: 'focus-top-bar-symbolic',
            name: 'PanelPage',
        });

        this._settings = settings;
        this._useDimmedClass =
            Adw.get_major_version() * 100 + Adw.get_minor_version() >= 107;

        this._buildIndicatorGroup();
        this._buildPositionGroup();
        this._buildInfoGroup();
    }

    _buildIndicatorGroup() {
        const group = new Adw.PreferencesGroup({
            title: _('Indicator'),
            description: _('Customize the panel button appearance'),
        });

        const showLabelRow = new Adw.SwitchRow({
            title: _('Show Application Name'),
            subtitle: _(
                'Display the name of the focused application in the panel'
            ),
        });
        this._settings.bind(
            'show-label',
            showLabelRow,
            'active',
            Gio.SettingsBindFlags.DEFAULT
        );
        group.add(showLabelRow);

        this.add(group);
    }

    _buildPositionGroup() {
        const group = new Adw.PreferencesGroup({
            title: _('Position'),
            description: _('Configure where the indicator appears in the panel'),
        });

        const panelBoxRow = new Adw.ComboRow({
            title: _('Panel Area'),
            subtitle: _('Choose which section of the panel to use'),
        });

        const panelBoxModel = new Gtk.StringList();
        panelBoxModel.append(_('Left'));
        panelBoxModel.append(_('Center'));
        panelBoxModel.append(_('Right'));
        panelBoxRow.model = panelBoxModel;

        const panelBoxValue = this._settings.get_string('panel-box');
        const boxIndex = ['left', 'center', 'right'].indexOf(panelBoxValue);
        panelBoxRow.selected = boxIndex >= 0 ? boxIndex : 2;

        panelBoxRow.connect('notify::selected', widget => {
            const selected = ['left', 'center', 'right'][widget.selected];
            this._settings.set_string('panel-box', selected);
        });

        group.add(panelBoxRow);

        const positionOffsetRow = new Adw.SpinRow({
            title: _('Position Offset'),
            subtitle: _(
                'Fine-tune position (0 = default, negative = left, positive = right)'
            ),
            adjustment: new Gtk.Adjustment({
                lower: -10,
                upper: 10,
                step_increment: 1,
                page_increment: 1,
                value: this._settings.get_int('position-in-box'),
            }),
        });

        this._settings.bind(
            'position-in-box',
            positionOffsetRow,
            'value',
            Gio.SettingsBindFlags.DEFAULT
        );

        group.add(positionOffsetRow);
        this.add(group);
    }

    _buildInfoGroup() {
        const group = new Adw.PreferencesGroup();

        const infoBox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 12,
            margin_top: 12,
            margin_bottom: 12,
            margin_start: 12,
            margin_end: 12,
        });
        infoBox.add_css_class('caption');

        const infoIcon = new Gtk.Image({
            icon_name: 'dialog-information-symbolic',
            pixel_size: 16,
        });

        const infoLabel = new Gtk.Label({
            label: _(
                'Icon-only mode? ...try pushing the indicator to the end of the panel'
            ),
            tooltip_markup: _(
                'Set the offset to <b>10</b> to place the button at the very end of the top panel'
            ),
            wrap: true,
            max_width_chars: 60,
            xalign: 0,
            hexpand: true,
            use_markup: true,
        });
        infoLabel.add_css_class(
            this._useDimmedClass ? 'dimmed' : 'dim-label'
        );

        group.add_css_class('card');

        infoBox.append(infoIcon);
        infoBox.append(infoLabel);
        group.add(infoBox);
        this.add(group);
    }
}
