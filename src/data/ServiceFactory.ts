import { capitalizeFirstLetter } from '../utils/StringUtils'

/**
 * Property names which are read by the runtime / tooling on any object (e.g. `await proxy`
 * reads 'then', JSON.stringify reads 'toJSON'). They must not be treated as service methods.
 */
const nonServiceMethodNames: string[] = [
  'then',
  'catch',
  'finally',
  'toJSON',
  'constructor',
  'toString',
  'valueOf',
  'inspect',
  'asymmetricMatch',
  '$$typeof',
  '@@__IMMUTABLE_ITERABLE__@@',
  '@@__IMMUTABLE_RECORD__@@',
]

function parseResponseBody(contentString: string): any {
  if (!contentString || contentString.trim() == '') {
    return { return: null, fault: 'Empty response' }
  }
  try {
    const parsed: any = JSON.parse(contentString)
    if (parsed === null || typeof parsed !== 'object') {
      return { return: parsed, fault: null }
    }
    return parsed
  } catch (e) {
    return { return: null, fault: 'Invalid response (no JSON)' }
  }
}

/**
 * Creates a client for a UJMW service: every method call is sent as
 * POST {baseUrl}/{MethodName} with the first argument as JSON body.
 * Resolves the UJMW envelope `{ return, fault }`; HTTP, network and parsing errors are
 * reported as `fault` (the promise does not reject).
 */
export function createServiceProxy<TService extends object>(
  baseUrl: string,
  headersFactory?: () => any,
  additionalBodyPropertiesFactory?: () => any,
): TService {
  const normalizedBaseUrl: string = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
  return new Proxy({} as TService, {
    get: (target, propertyName: string | symbol) => {
      if (typeof propertyName !== 'string') return undefined
      if (nonServiceMethodNames.includes(propertyName)) return undefined
      // Return a function that makes an HTTP request when any method is called
      return async (...args: any[]) => {
        const url = `${normalizedBaseUrl}/${capitalizeFirstLetter(propertyName)}`
        const headers = headersFactory ? headersFactory() : {}
        const additionalBodyProperties = additionalBodyPropertiesFactory
          ? additionalBodyPropertiesFactory()
          : {}
        const bodyProperties: any = args[0]
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ...additionalBodyProperties, ...bodyProperties }),
        }).catch((error) => {
          console.error('Error:', error)
          return null
        })
        if (!response) {
          return { return: null, fault: 'Network error' }
        }

        if (!response.ok) {
          return { return: null, fault: response.statusText }
        }

        if (response.status === 204) {
          return { return: null, fault: 'Empty response' }
        }

        let contentString: string
        try {
          if (typeof response.text === 'function') {
            contentString = await response.text()
          } else {
            // minimal Response implementations (e.g. mocks) may only offer json()
            return parseResponseBody(JSON.stringify(await response.json()))
          }
        } catch (e) {
          return { return: null, fault: 'Invalid response' }
        }
        return parseResponseBody(contentString)
      }
    },
  })
}
