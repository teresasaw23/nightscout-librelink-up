/**
 * Interfaces related to the Nightscout API
 *
 * SPDX-License-Identifier: MIT
 */

export interface NightscoutAPI {
	lastEntry(): Promise<Entry | null>;
	uploadEntries(entries: Entry[]): Promise<void>;
}

export interface NightscoutConfig {
	nightscoutApiToken: string;
	nightscoutBaseUrl: string;
	nightscoutDevice: string;
	nightscoutApp: string;
}

export interface Entry {
	date: Date;
	sgv: number;
	direction?: Direction;
}

export enum Direction {
	SingleDown = 'SingleDown',
	FortyFiveDown = 'FortyFiveDown',
	Flat = 'Flat',
	FortyFiveUp = 'FortyFiveUp',
	SingleUp = 'SingleUp',
	NotComputable = 'NOT COMPUTABLE',
}

export interface BaseEntryPayload {
	type: string;
	sgv: number;
	direction: string | undefined;
	device: string;
	date: number;
}

export function mapEntryToBasePayload(entry: Entry, device: string): BaseEntryPayload {
	return {
		type: "sgv",
		sgv: entry.sgv,
		direction: entry.direction?.toString(),
		device,
		date: entry.date.getTime(),
	};
}
