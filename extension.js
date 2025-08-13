/* extension.js
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';

let quoteWidget;
let quotesData = [];

// Function to get a random quote
function getRandomQuote() {
    if (quotesData.length === 0) {
        return {
            text_devanagari: "कोई उद्धरण उपलब्ध नहीं है।",
            text_english: "No quotes available.",
            source: ""
        };
    }
    const randomIndex = Math.floor(Math.random() * quotesData.length);
    return quotesData[randomIndex];
}

// Function to update the quote on the panel
function updateQuote() {
    const quote = getRandomQuote();
    // Use multi-line text for better readability in the notification area
    const quoteText = `${quote.text_devanagari}\n\n${quote.text_english}\n- ${quote.source}`;
    quoteWidget.quoteLabel.set_text(quoteText);
}

// This is a custom widget for our quote, so we can style it correctly.
const QuoteWidget = GObject.registerClass(
    { GTypeName: 'DailyQuotesWidget' },
    class QuoteWidget extends St.Bin {
        _init() {
            super._init({
                style_class: 'message-list-item', // Use the built-in notification style
                x_expand: true,
                x_align: Clutter.ActorAlign.FILL,
                y_align: Clutter.ActorAlign.START
            });

            this.quoteLabel = new St.Label({
                text: "Loading quote...",
                style: `
                    padding: 12px;
                    text-align: center;
                    font-weight: bold;
                    line-height: 1.5;
                `
            });
            
            this.set_child(this.quoteLabel);
        }
    }
);

export default class DailyQuotesExtension extends Extension {
    // This function is called when the extension is first loaded
    enable() {
        // Create an instance of our custom quote widget
        quoteWidget = new QuoteWidget();

        // Load quotes from the JSON file
        const path = this.path + '/quotes.json';
        const file = Gio.File.new_for_path(path);
        file.load_contents_async(null, (source, result) => {
            try {
                let [success, contents, etag] = source.load_contents_finish(result);
                if (success) {
                    const contentsStr = new TextDecoder('utf-8').decode(contents);
                    quotesData = JSON.parse(contentsStr);
                    updateQuote(); // Update with a random quote once data is loaded
                }
            } catch (e) {
                logError(e, 'Failed to load quotes.json');
            }
        });

        // Add the quote widget to the notification message list's internal box
        Main.panel.statusArea.dateMenu.menu.box.add_child(quoteWidget);

        // Set up a timer to update the quote daily (e.g., every 24 hours)
        this._updateTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60 * 60 * 24, () => {
            updateQuote();
            return GLib.SOURCE_CONTINUE; // Continue the timer
        });
    }

    // This function is called when the extension is disabled
    disable() {
        // Clean up the timer
        if (this._updateTimer) {
            GLib.source_remove(this._updateTimer);
            this._updateTimer = null;
        }

        // Remove the quote widget from the notification area and destroy it
        quoteWidget.destroy();
        quoteWidget = null;
    }
}