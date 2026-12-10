import { marked } from 'marked'
import sanitizeHtml from 'sanitize-html'

/** @type {import('sanitize-html').IOptions} */
export const sanitizeOptions = {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'h1', 'h2'],
  allowedAttributes: {
    a: ['href', 'title', 'rel', 'target'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['https'] },
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
    img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }),
  },
}

/** @param {string} html */
export const sanitize = (html) => sanitizeHtml(html, sanitizeOptions)

/** @param {string} markdown */
export const renderMarkdown = (markdown) => sanitize(marked.parse(markdown, { async: false }))
