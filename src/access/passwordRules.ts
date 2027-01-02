/**
 * The shortest password a member can set (issue 18, Decisions). On its own,
 * so the forms in the browser can read it too.
 */
export const MIN_PASSWORD_LENGTH = 8

export const PASSWORD_TOO_SHORT = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
