import { Hono } from 'hono';
import type { Env } from '../models/types';
import servicesData from '../../data/services.json';

export const servicesRoute = new Hono<{ Bindings: Env }>();

servicesRoute.get('/', (c) => c.json(servicesData));
