import axios from 'axios';
import type { MonitoredChannel, ChannelMessage, SafetyCategory } from '../types/safety';

const API_BASE = 'http://localhost:5253/api';

export async function fetchChannels(): Promise<MonitoredChannel[]> {
  const { data } = await axios.get(`${API_BASE}/safety/channels`);
  return data;
}

export async function fetchMessages(params: {
  region?: string;
  category?: SafetyCategory;
  country?: string;
  limit?: number;
}): Promise<ChannelMessage[]> {
  const { data } = await axios.get(`${API_BASE}/safety/messages`, { params });
  return data;
}

export async function fetchRegions(country?: string): Promise<string[]> {
  const { data } = await axios.get(`${API_BASE}/safety/regions`, { params: { country } });
  return data;
}

export async function fetchCountries(): Promise<string[]> {
  const { data } = await axios.get(`${API_BASE}/safety/countries`);
  return data;
}

export async function addChannel(channel: {
  username: string;
  title?: string;
  region?: string;
  category?: SafetyCategory;
  country?: string;
}): Promise<{ id: number; username: string; message: string }> {
  const { data } = await axios.post(`${API_BASE}/safety/channels`, channel);
  return data;
}

export async function updateChannel(
  id: number,
  updates: { region?: string; category?: SafetyCategory; title?: string; country?: string; isActive?: boolean },
): Promise<void> {
  await axios.put(`${API_BASE}/safety/channels/${id}`, updates);
}

export async function deleteChannel(id: number): Promise<void> {
  await axios.delete(`${API_BASE}/safety/channels/${id}`);
}
