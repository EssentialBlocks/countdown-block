<?php

/**
 * Load google fonts.
 */

// Exit if accessed directly.
if (!defined('ABSPATH')) {
    exit;
}

class Countdown_Helper
{
    private static $instance;

    /**
     * Construct Method
     */
    public function __construct()
    {
        add_action('admin_enqueue_scripts', array($this, 'enqueues'));
        add_action('enqueue_block_assets', array($this, 'editor_canvas_styles'));
    }

    /**
     * Load the controls stylesheet inside the iframed editor canvas too.
     *
     * The parent window needs it for the inspector. Without its own copy in the
     * iframe, WordPress clones it in and warns that it "was added to the iframe
     * incorrectly". The same handle in both places stops the clone.
     */
    public function editor_canvas_styles()
    {
        if (!is_admin()) {
            return;
        }

        $modules_asset_path = COUNTDOWN_ADMIN_PATH . '/dist/modules.asset.php';
        if (!file_exists($modules_asset_path)) {
            return;
        }

        $controls_dependencies = require $modules_asset_path;
        $controls_version      = is_array($controls_dependencies) && isset($controls_dependencies['version']) ? $controls_dependencies['version'] : COUNTDOWN_VERSION;

        wp_enqueue_style(
            'countdown-editor-css',
            COUNTDOWN_ADMIN_URL . 'dist/modules.css',
            array(),
            $controls_version,
            'all'
        );
    }

    /**
     * Register the plugin
     */
    public static function register()
    {
        if (null === self::$instance) {
            self::$instance = new self;
        }

        return self::$instance;
    }

    /**
     * Enqueue function
     */
    public function enqueues()
    {
        global $pagenow;

        /**
         * Only for admin add/edit pages/posts
         */
        $query_string = isset($_SERVER['QUERY_STRING']) ? sanitize_text_field(wp_unslash($_SERVER['QUERY_STRING'])) : '';

        if ($pagenow == 'post-new.php' || $pagenow == 'post.php' || $pagenow == 'site-editor.php' || ($pagenow == 'themes.php' && !empty($query_string) && strpos($query_string, 'gutenberg-edit-site') !== false)) {

            $modules_asset_path = COUNTDOWN_ADMIN_PATH . '/dist/modules.asset.php';
            if (!file_exists($modules_asset_path)) {
                return;
            }

            $controls_dependencies = require $modules_asset_path;
            if (!is_array($controls_dependencies)) {
                $controls_dependencies = array();
            }
            $controls_deps    = isset($controls_dependencies['dependencies']) && is_array($controls_dependencies['dependencies']) ? $controls_dependencies['dependencies'] : array();
            $controls_version = isset($controls_dependencies['version']) ? $controls_dependencies['version'] : COUNTDOWN_VERSION;

            wp_register_script(
                "countdown-controls-util",
                COUNTDOWN_ADMIN_URL . '/dist/modules.js',
                $controls_deps,
                $controls_version,
                true
            );

            /**
             * `CountdownBlockLocalize`, not `EssentialBlocksLocalize`.
             *
             * `wp_localize_script()` emits a plain global `var`. Every plugin in
             * the Essential Blocks family emitted the same name, so the last one
             * printed replaced everyone else's data, and the bundles read it at
             * render time. This object had no `responsiveBreakpoints`, so when it
             * printed last every sibling's editor media queries became
             * `max-width: undefinedpx`; with Essential Blocks core active it also
             * replaced core's object.
             *
             * The build maps the bundle's free `EssentialBlocksLocalize` /
             * `eb_conditional_localize` references onto these names via
             * `config/localize.js` (see `config/modules.webpack.config.js`).
             * Keep the two in sync.
             */
            wp_localize_script('countdown-controls-util', 'CountdownBlockLocalize', array(
                'eb_wp_version'         => (float) get_bloginfo('version'),
                'rest_rootURL'          => get_rest_url(),
                // supportPanel builds image paths off this.
                'eb_plugins_url'        => COUNTDOWN_ADMIN_URL,
                'ajax_url'              => admin_url('admin-ajax.php'),
                // StyleComponent builds the editor's tablet/mobile media queries
                // from this; without it they render as `max-width: undefinedpx`.
                'responsiveBreakpoints' => self::get_responsive_breakpoints(),
                // typography-control-v2 disables Google fonts only on "false".
                'googleFont'            => 'true',
                'fontAwesome'           => 'false',
                // ebConditionalRegisterBlockType() destructures `all_blocks`, and
                // supportPanel indexes `all_blocks_default` without a guard.
                'all_blocks'            => (object) array(),
                'all_blocks_default'    => (object) array(),
            ));

            if ($pagenow == 'post-new.php' || $pagenow == 'post.php') {
                wp_localize_script('countdown-controls-util', 'CountdownBlockConditionalLocalize', array(
                    'editor_type' => 'edit-post'
                ));
            } else if ($pagenow == 'site-editor.php' || $pagenow == 'themes.php') {
                wp_localize_script('countdown-controls-util', 'CountdownBlockConditionalLocalize', array(
                    'editor_type' => 'edit-site'
                ));
            }

            wp_enqueue_style(
                'countdown-editor-css',
                COUNTDOWN_ADMIN_URL . 'dist/modules.css',
                array(),
                $controls_version,
                'all'
            );
        }
    }

    /**
     * Responsive breakpoints handed to the editor controls.
     *
     * Defaults match the values the frontend style handler generates against
     * (tablet 1024, mobile 767). If Essential Blocks is active and the user has
     * customised its breakpoints, honour that instead.
     *
     * @return array{tablet:int,mobile:int}
     */
    public static function get_responsive_breakpoints()
    {
        $breakpoints = array(
            'tablet' => 1024,
            'mobile' => 767,
        );

        $eb_settings = get_option('eb_settings', array());
        if (!is_array($eb_settings) || empty($eb_settings['responsiveBreakpoints'])) {
            return $breakpoints;
        }

        $saved = $eb_settings['responsiveBreakpoints'];
        if (is_string($saved)) {
            $saved = json_decode($saved, true);
        }
        if (!is_array($saved)) {
            return $breakpoints;
        }

        foreach (array('tablet', 'mobile') as $device) {
            if (isset($saved[$device]) && is_numeric($saved[$device]) && (int) $saved[$device] > 0) {
                $breakpoints[$device] = (int) $saved[$device];
            }
        }

        return $breakpoints;
    }

    /**
     * Block Register Function
     */
    public static function get_block_register_path($blockname, $blockPath)
    {
        // Never float-cast a WP version string: "5.10" would cast to 5.1.
        // version_compare( $wp, '5.7', '<' ) is exactly the old "<= 5.6" intent.
        if (version_compare(get_bloginfo('version'), '5.7', '<')) {
            return $blockname;
        } else {
            return $blockPath;
        }
    }
}

Countdown_Helper::register();
