/**
 * Namespaced stand-ins for the globals the shared `controls` bundle reads.
 *
 * `controls/src` refers to `EssentialBlocksLocalize`, `eb_conditional_localize`
 * and `EssentialBlocksProLocalize` as free variables. Every plugin in the
 * Essential Blocks family used to emit those names with `wp_localize_script()`,
 * which produces a plain global `var`, so the last script printed on the page
 * replaced everyone else's data. The bundles read the object lazily, at React
 * render time, after every `-js-extra` block has run, so one plugin without
 * `responsiveBreakpoints` turned every plugin's editor media queries into
 * `max-width: undefinedpx`.
 *
 * `controls` is a git submodule shared with the sibling plugins, so those
 * references cannot be edited here. `config/modules.webpack.config.js` registers
 * a webpack ProvidePlugin that resolves each free variable to the matching
 * export below, so every consumer inside this plugin's `dist/modules.js` reads
 * Countdown's own data and nothing else.
 *
 * The names emitted from PHP live in `includes/helpers.php`
 * (`Countdown_Helper::enqueues()`). Keep the two in sync.
 */

/**
 * Read a global object, or undefined when it is absent or not an object.
 *
 * @param {string} name Global variable name.
 * @return {Object|undefined} The object, if there is one.
 */
function readGlobalObject( name ) {
	if ( typeof window === "undefined" ) {
		return undefined;
	}

	const value = window[ name ];

	return value && typeof value === "object" ? value : undefined;
}

/**
 * Editor data. Emitted as `CountdownBlockLocalize`.
 *
 * Falls back to an empty object because `controls/src/helpers/index.js`
 * destructures this without an optional chain.
 */
export const EssentialBlocksLocalize = readGlobalObject( "CountdownBlockLocalize" ) || {};

/**
 * Which editor is running. Emitted as `CountdownBlockConditionalLocalize`.
 */
export const eb_conditional_localize =
	readGlobalObject( "CountdownBlockConditionalLocalize" ) || {};

/**
 * Essential Blocks Pro's data, if Pro happens to be installed.
 *
 * Deliberately not namespaced and not defaulted: this plugin never emits it,
 * and `dynamic-field/components/InputController.js` tests the bare identifier,
 * which throws a ReferenceError when no script has declared the global.
 * Resolving it to `undefined` keeps that test falsy.
 */
export const EssentialBlocksProLocalize = readGlobalObject( "EssentialBlocksProLocalize" );
