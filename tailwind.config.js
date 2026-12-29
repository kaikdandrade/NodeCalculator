module.exports = {
    content: ['./index.html', './js/**/*.js'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
                mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
            },
            keyframes: {
                panelIn: {
                    from: { opacity: '0', transform: 'translateY(6px)' },
                    to: { opacity: '1', transform: 'none' },
                },
                moneyFloat: {
                    from: { opacity: '1', marginTop: '0px', transform: 'translateX(-50%)' },
                    to: { opacity: '0', marginTop: '-44px', transform: 'translateX(-50%)' },
                },
            },
            animation: {
                'panel-in': 'panelIn 0.15s ease-out',
                'money-float': 'moneyFloat 1s ease-out forwards',
            },
        },
    },
};
