Daily Quotes GNOME Extension
A simple GNOME Shell extension that displays a daily, inspirational quote in the notification and calendar area. It's a great way to get a quick dose of motivation every day.

The extension is designed to be lightweight and to not interfere with your panel layout. It loads a random quote from a local quotes.json file once a day.

Features
Daily Motivation: Displays a new quote every 24 hours.

Multilingual Support: Currently includes quotes in both Devanagari and English.

Seamless Integration: The quote is placed in the notification list, keeping your top panel clean and uncluttered.

Easy Customization: Easily add your own quotes to the quotes.json file.

Installation
Clone the Repository: Open a terminal and clone this repository into the correct GNOME extensions folder.

git clone https://github.com/aryanDramtel/Daily-Quotes-GNOME-Extension.git ~/.local/share/gnome-shell/extensions/daily-quotes@nayra

(Note: If you used a different repository name, you'll need to adjust the URL.)

Enable the Extension:

Log out of your GNOME session and log back in.

Open the "Extensions" app (or use gnome-extensions-app) and enable the "Daily Quotes" extension.

Customization: Adding Your Own Quotes
You can easily add your own quotes by editing the quotes.json file located in the extension's directory: ~/.local/share/gnome-shell/extensions/daily-quotes@nayra/quotes.json.

The file is a simple JSON array. Each object in the array represents a single quote and should have three properties: text_devanagari, text_english, and source.

Here is an example of the format:

[
  {
    "text_devanagari": "सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः ।",
    "text_english": "May all be happy; may all be free from illness.",
    "source": "Brihadaranyaka Upanishad"
  },
  {
    "text_devanagari": "अहिंसा परमो धर्मः।",
    "text_english": "Non-violence is the highest virtue.",
    "source": "Mahabharata"
  }
]

Make sure you follow the JSON format strictly, including commas between each quote object in the array.

Alternative: Display on the Top Bar
As a reference, if you prefer to have the quote displayed directly on your top panel, you can use the code below. Please be aware that this can cause layout issues with the other panel icons if the quotes are too long.

To use this alternative, you would need to replace the contents of your extension.js file with the code below.



// This is an alternative version of the extension that places the quote
// directly on the top GNOME Shell panel. Use this code as a reference
// or to replace the main extension.js file if you prefer this layout.

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import Gio from 'gi://Gio';

let quoteLabel;
let quotesData = [];
// Variables to store the original date menu and its parent
let _dateMenu;
let _dateMenuOriginalParent;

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
    // Concatenate the three strings into a single line
    quoteLabel.set_text(
        `${quote.text_devanagari} | ${quote.text_english} - ${quote.source}`
    );
}

export default class DailyQuotesExtension extends Extension {
    // This function is called when the extension is first loaded
    enable() {
        // --- Panel Layout Manipulation ---
        // Get a reference to the date menu and its parent
        _dateMenu = Main.panel.statusArea.dateMenu;
        _dateMenuOriginalParent = _dateMenu.get_parent();

        // Remove the date menu from its original center position
        _dateMenuOriginalParent.remove_child(_dateMenu);

        // Add the date menu to the right side of the panel
        // We use insert_child_at_index(..., 0) to place it at the beginning
        // of the right box, before the other icons.
        Main.panel._rightBox.insert_child_at_index(_dateMenu, 0);

        // --- Quote Label Setup ---
        // Create a new label for the GNOME top panel with fixed width and ellipsis
        quoteLabel = new St.Label({
            style_class: 'panel-label',
            text: "Loading quote...",
            y_align: Clutter.ActorAlign.CENTER,
            x_align: Clutter.ActorAlign.CENTER,
            // The style properties below fix the layout issue
            style: `
                padding: 0 8px;
                font-weight: bold;
                max-width: 50vw; /* Sets a maximum width to prevent overflow */
                text-overflow: ellipsis; /* Truncates long text with '...' */
            `
        });
        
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

        // Add the quote label to the now-empty center box
        Main.panel._centerBox.add_child(quoteLabel);

        // Set up a timer to update the quote daily (e.g., every 24 hours)
        this._updateTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60 * 60 * 24, () => {
            updateQuote();
            return GLib.SOURCE_CONTINUE; // Continue the timer
        });
    }

    // This function is called when the extension is disabled
    disable() {
        // --- Revert Panel Layout Changes ---
        // Remove the date menu from the right box
        Main.panel._rightBox.remove_child(_dateMenu);
        // Put the date menu back in its original center box
        _dateMenuOriginalParent.insert_child_at_index(_dateMenu, 0);

        // --- Clean up the Quote Label ---
        // Clean up the timer
        if (this._updateTimer) {
            GLib.source_remove(this._updateTimer);
            this._updateTimer = null;
        }

        // Remove the quote label from the panel
        quoteLabel.destroy();
        quoteLabel = null;

        // Reset the variables to avoid memory leaks
        _dateMenu = null;
        _dateMenuOriginalParent = null;
    }
}

