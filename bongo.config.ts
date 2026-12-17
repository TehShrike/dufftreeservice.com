import type { Config } from 'bongo'

export default {
	$site: {
		title: 'Duff Tree Service',
		url: 'https://www.dufftreeservice.com/',
		lang: 'en',
	},
	$utils: {
		json_ld: (value: unknown) => {
			if (value === undefined) {
				throw new Error('json_ld was given undefined: check that every service_pricing name has a file in data/service_pricing/')
			}
			return JSON.stringify(value).replaceAll('</', '<\\/')
		},
	},
	$images: {
		widths: [400, 800, 1200, 1600],
		formats: ['webp'],
	},
} satisfies Config
