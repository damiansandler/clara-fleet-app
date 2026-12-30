/** The last address of each list, with its filters, so that a page goes back to it as it was. */
const last = {};
export const rememberList = (path) => {
    last[path.split('?')[0]] = path;
};
export const listPath = (path) => last[path] ?? path;
