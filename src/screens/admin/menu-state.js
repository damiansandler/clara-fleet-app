const KEY = 'clara-fleet:menu-folded';
let folded = null;
/** Each screen draws the menu again, so how it was left lives here, and in the browser when it lets us save. */
export function menuFolded() {
    if (folded === null) {
        try {
            folded = localStorage.getItem(KEY) === '1';
        }
        catch {
            folded = false;
        }
    }
    return folded;
}
export function rememberMenu(next) {
    folded = next;
    try {
        localStorage.setItem(KEY, next ? '1' : '0');
    }
    catch {
        // It's remembered until the page is reloaded.
    }
}
