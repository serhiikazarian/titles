(function () {
    'use strict';

    if (window.plugin_subshift_ready) return;
    window.plugin_subshift_ready = true;

    // Player → subtitle settings → "Змістити час": replaces Lampa's list of shifts
    // (e.g. ±1, 2, 3, 5, 10, 20 … 200 s) with every whole second from −30 to +30.
    //
    // Lampa stores the picked entry's value in 'player_subs_shift_time' and shifts subtitles
    // by that many seconds, so any whole number works. Only that menu is changed: it must be
    // titled with Lampa's own "Shift time" text, and every entry must be a whole number of
    // seconds, 0 included, whose title shows that same number. Anything else is left alone.

    var RANGE = 30;

    function number(value) {
        var n = typeof value === 'number' ? value : (typeof value === 'string' && /^[+-]?\d+$/.test(value.trim()) ? Number(value) : NaN);
        return isFinite(n) && Math.floor(n) === n ? n : NaN;
    }

    function shownNumber(title) {
        var m = /^\s*([+-]?\d+)/.exec(String(title || ''));
        return m ? Number(m[1]) : NaN;
    }

    function isShiftMenu(params) {
        if (!params || !Array.isArray(params.items) || params.items.length < 3) return false;

        var title = '';
        try { title = Lampa.Lang.translate('settings_rest_time'); } catch (e) {}
        if (!title || params.title !== title) return false;

        var hasZero = false;
        for (var i = 0; i < params.items.length; i++) {
            var item  = params.items[i];
            var value = number(item && item.value);
            if (isNaN(value) || shownNumber(item.title) !== value) return false;
            if (value === 0) hasZero = true;
        }
        return hasZero;
    }

    // Keep Lampa's own wording for the unit (" sec.", " сек.") by reading it off an existing entry.
    function unitOf(items) {
        for (var i = 0; i < items.length; i++) {
            var rest = String(items[i].title || '').replace(/^\s*[+-]?\d+/, '');
            if (rest) return rest;
        }
        return ' sec.';
    }

    function shiftItems(original) {
        var unit    = unitOf(original);
        var current = String(Lampa.Storage.get('player_subs_shift_time', '0'));
        var items   = [];

        for (var s = -RANGE; s <= RANGE; s++) {
            items.push({
                title: (s > 0 ? '+' : '') + s + unit,
                value: s,
                selected: current === String(s)
            });
        }
        return items;
    }

    function patchSelect() {
        if (!Lampa.Select || typeof Lampa.Select.show !== 'function' || Lampa.Select.show.__subshift) return;

        var original = Lampa.Select.show;

        var patched = function (params) {
            try {
                if (isShiftMenu(params)) {
                    var copy = {};
                    for (var key in params) copy[key] = params[key];
                    copy.items = shiftItems(params.items);
                    params = copy;
                }
            } catch (e) {}

            return original.apply(this, [params].concat(Array.prototype.slice.call(arguments, 1)));
        };

        patched.__subshift = true;
        Lampa.Select.show = patched;
    }

    if (window.appready) {
        patchSelect();
    } else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') patchSelect();
        });
    }
})();
