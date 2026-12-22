        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['var(--font)', 'sans-serif'],
                    },
                    colors: {
                        surface: 'rgb(var(--t-bg) / <alpha-value>)',
                        card: 'rgb(var(--t-panel) / <alpha-value>)',
                        espresso: {
                            DEFAULT: 'rgb(var(--t-teal) / <alpha-value>)',
                            hover: 'color-mix(in srgb, var(--teal) 82%, black)',
                            soft: 'color-mix(in srgb, var(--teal) 8%, transparent)',
                        },
                        gold: {
                            DEFAULT: 'rgb(var(--t-amber) / <alpha-value>)',
                            soft: 'var(--amber-dim)',
                        },
                        ink: {
                            DEFAULT: 'var(--ink)',
                            muted: 'var(--ink-soft)',
                            subtle: 'var(--ink-faint)',
                        }
                    },
                    boxShadow: {
                        'soft': '0 4px 24px rgba(43, 29, 20, 0.04)',
                        'card-hover': '0 10px 30px rgba(43, 29, 20, 0.08)',
                        'float': '0 24px 60px rgba(43, 29, 20, 0.09)',
                    }
                }
            }
        };
    