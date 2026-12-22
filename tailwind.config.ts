import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        /** 화면이 낮은 폰(iPhone SE 등) */
        short: { raw: '(max-height: 619px)' },
      },
      colors: {
        /** 화면 바탕. 카드(흰색)와 구분만 되는 옅은 회색 */
        canvas: '#f3f5f6',
        ink: '#0f172a',
        /** 앱 색 = 내려치기 화살표 */
        brand: { DEFAULT: '#0f766e', soft: '#e6f3f1', deep: '#115e59' },
        /** "지금 치는 곳" 한 가지 뜻으로만 쓴다 */
        now: { DEFAULT: '#c2410c', soft: '#fed7aa', deep: '#9a3412' },
      },
    },
  },
  plugins: [],
} satisfies Config;
