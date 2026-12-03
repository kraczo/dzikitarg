import type { FastifyRequest } from 'fastify';
import { getConfig } from './config.js';

const prototypeHost = 'prototype.kraczo.2ap.pl';

export function isPrototype(request: FastifyRequest) {
  return request.hostname === prototypeHost || request.hostname === 'dzikitarg.pl';
}

export const serviceName = 'dzikitarg.pl';

export function serviceOrigin(request: FastifyRequest) {
  return isPrototype(request) ? 'https://' + request.hostname : getConfig().PUBLIC_APP_URL;
}

export const serviceLogo = '/brand/dzikitarg/udostepnij.png?v=dt-2';
