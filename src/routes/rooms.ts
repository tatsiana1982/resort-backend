import { Hono } from 'hono';
import type { Env } from '../models/types';
import roomsData from '../../data/rooms.json';

export const roomsRoute = new Hono<{ Bindings: Env }>();

roomsRoute.get('/', (c) => c.json({ rooms: roomsData }));
