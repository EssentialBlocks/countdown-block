/**
 * Build config for `dist/modules.js` — this plugin's copy of the shared
 * `controls` bundle.
 *
 * Extends `controls/webpack.config.js` rather than replacing it, so entry
 * points, output paths and the `EBCountdownControls` library name keep coming
 * from the submodule. The additions are the ProvidePlugin that rebinds the
 * Essential Blocks globals the submodule reads onto Countdown's own names —
 * see `config/localize.js` for why — and `config/localize-loader.js`, which
 * turns the one explicit `window?.eb_conditional_localize` read into a free
 * reference so the ProvidePlugin can rebind it too.
 *
 * Build with, from the plugin root:
 *
 *     npm run build:controls
 */
const path = require( "path" );

const controlsDir = path.resolve( __dirname, "..", "controls" );

// The build runs out of `controls/`, so webpack lives in `controls/node_modules`.
// Resolving from this file's own directory would miss it.
const webpack = require( require.resolve( "webpack", { paths: [ controlsDir ] } ) );

const baseConfig = require( path.join( controlsDir, "webpack.config.js" ) );

const localizeModule = path.resolve( __dirname, "localize.js" );

module.exports = {
	...baseConfig,
	module: {
		...baseConfig.module,
		rules: [
			{
				test: /\.[jt]sx?$/,
				include: path.join( controlsDir, "src" ),
				enforce: "pre",
				use: [ path.resolve( __dirname, "localize-loader.js" ) ],
			},
			...baseConfig.module.rules,
		],
	},
	plugins: [
		...baseConfig.plugins,
		new webpack.ProvidePlugin( {
			EssentialBlocksLocalize: [ localizeModule, "EssentialBlocksLocalize" ],
			eb_conditional_localize: [ localizeModule, "eb_conditional_localize" ],
			EssentialBlocksProLocalize: [ localizeModule, "EssentialBlocksProLocalize" ],
		} ),
	],
};
