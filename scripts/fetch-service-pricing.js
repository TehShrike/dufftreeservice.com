import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const services = ['tree_removal', 'tree_trimming', 'limb_removal', 'tree_planting']
const business_id = 'https://www.dufftreeservice.com/#business'
const output_dir = join(import.meta.dirname, '..', 'data', 'service_pricing')
const check_only = process.argv.includes('--check')

const index_path = join(import.meta.dirname, '..', 'content', 'index.hbs')
const index_business_ids = [...(await readFile(index_path, 'utf8')).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
	.flatMap(([, json]) => JSON.parse(json))
	.filter(entry => entry['@type'] === 'LocalBusiness')
	.map(entry => entry['@id'])

if (!index_business_ids.includes(business_id)) {
	throw new Error(`content/index.hbs has no LocalBusiness with "@id": "${business_id}" (found: ${JSON.stringify(index_business_ids)}). Update business_id in scripts/fetch-service-pricing.js to match.`)
}

const fetch_service = async service => {
	const response = await fetch(`https://embed.instantestimatecentral.com/dufftreeservice/${service}.jsonld`)
	if (!response.ok) {
		throw new Error(`${service}.jsonld: HTTP ${response.status}`)
	}
	return JSON.stringify({
		...await response.json(),
		provider: { '@id': business_id },
	}, null, '\t') + '\n'
}

const read_saved = service => readFile(join(output_dir, `${service}.json`), 'utf8').catch(() => null)

const results = await Promise.all(services.map(async service => {
	const [fetched, saved] = await Promise.all([fetch_service(service), read_saved(service)])
	return { service, fetched, changed: fetched !== saved }
}))

const changed = results.filter(({ changed }) => changed)

if (check_only) {
	if (changed.length === 0) {
		console.log('Service pricing is up to date.')
	} else {
		console.log(`Service pricing has changed for: ${changed.map(({ service }) => service).join(', ')}`)
		console.log('Run `pnpm run update_service_pricing` to download the new values.')
		process.exitCode = 1
	}
} else {
	await mkdir(output_dir, { recursive: true })
	await Promise.all(changed.map(({ service, fetched }) => writeFile(join(output_dir, `${service}.json`), fetched)))
	console.log(changed.length === 0
		? 'Service pricing is already up to date.'
		: `Updated: ${changed.map(({ service }) => service).join(', ')}`)
}
