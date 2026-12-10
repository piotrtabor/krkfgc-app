import config from '@payload-config'
import { getPayload } from 'payload'

/** Payload's Local API. `getPayload` caches the instance, so this is cheap to call. */
export const getPayloadClient = () => getPayload({ config })
