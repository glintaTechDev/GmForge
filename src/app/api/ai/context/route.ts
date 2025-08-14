import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

type ContentType = 'items' | 'quests' | 'npcs' | 'all' | 'item' | 'quest' | 'npc';

function buildContextSummary(type: Exclude<ContentType, 'all'>, rows: any[]): string {
	if (!rows || rows.length === 0) return 'No matching context found.';
	switch (type) {
		case 'items':
		case 'item':
			return rows
				.map((r) => `Item#${r.entry}: ${r.name} [quality=${r.quality}, ilvl=${r.itemlevel}] - ${r.description || ''}`)
				.join('\n');
		case 'quests':
		case 'quest':
			return rows
				.map((r) => `Quest#${r.entry}: ${r.title} (lvl ${r.questlevel}) - ${r.details?.slice(0, 140) || ''}`)
				.join('\n');
		case 'npcs':
		case 'npc':
			return rows
				.map((r) => `NPC#${r.entry}: ${r.name}${r.subname ? ` <${r.subname}>` : ''} [${r.minlevel}-${r.maxlevel}]`)
				.join('\n');
	}
}

async function handleContextRequest(type: ContentType, query: string, rawLimit: number) {
	const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 10;

	if (!query) {
		return { error: 'query is required' };
	}

	const responses: any[] = [];
	const run = async (t: Exclude<ContentType, 'all'>) => {
		let sql = '';
		let params: any[] = [];
		switch (t) {
			case 'items':
			case 'item': {
				sql = `SELECT entry, name, description, Quality AS quality, ItemLevel AS itemlevel
				FROM item_template
				WHERE name LIKE ? OR description LIKE ?
				ORDER BY entry ASC
				LIMIT ?`;
				params = [`%${query}%`, `%${query}%`, limit];
				break;
			}
			case 'quests':
			case 'quest': {
				sql = `SELECT entry, Title AS title, Details AS details, QuestLevel AS questlevel
				FROM quest_template
				WHERE Title LIKE ? OR Details LIKE ? OR Objectives LIKE ?
				ORDER BY entry ASC
				LIMIT ?`;
				params = [`%${query}%`, `%${query}%`, `%${query}%`, limit];
				break;
			}
			case 'npcs':
			case 'npc': {
				sql = `SELECT Entry AS entry, Name AS name, SubName AS subname, MinLevel AS minlevel, MaxLevel AS maxlevel
				FROM creature_template
				WHERE Name LIKE ? OR SubName LIKE ?
				ORDER BY entry ASC
				LIMIT ?`;
				params = [`%${query}%`, `%${query}%`, limit];
				break;
			}
			default: {
				console.error(`Unknown content type: ${t}`);
				sql = '';
				params = [];
				break;
			}
		}
		
		if (!sql.trim()) {
			console.error(`Empty SQL generated for type: ${t}, query: ${query}`);
			responses.push({ type: t, data: [], summary: 'No query generated' });
			return;
		}
		
		const data = await dbManager.query('mangos0', sql, params);
		responses.push({ type: t, data, summary: buildContextSummary(t, data) });
	};

	if (type === 'all') {
		await Promise.all(['items','quests','npcs'].map(t => run(t as Exclude<ContentType,'all'>)));
		return { type, query, results: responses };
	}

	await run(type as Exclude<ContentType,'all'>);
	return responses[0];
}

export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const type = (searchParams.get('type') || 'items') as ContentType;
		const query = (searchParams.get('query') || '').trim();
		const rawLimit = parseInt(searchParams.get('limit') || '10', 10);

		const result = await handleContextRequest(type, query, rawLimit);
		if (result.error) {
			return NextResponse.json({ error: result.error }, { status: 400 });
		}
		return NextResponse.json(result);
	} catch (error) {
		console.error('Context fetch error:', error);
		return NextResponse.json({ error: 'Failed to fetch context' }, { status: 500 });
	}
}

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();
		const type = (body.type || 'items') as ContentType;
		const query = (body.query || '').trim();
		const rawLimit = parseInt(body.limit || '10', 10);

		const result = await handleContextRequest(type, query, rawLimit);
		if (result.error) {
			return NextResponse.json({ error: result.error }, { status: 400 });
		}
		return NextResponse.json(result);
	} catch (error) {
		console.error('Context fetch error:', error);
		return NextResponse.json({ error: 'Failed to fetch context' }, { status: 500 });
	}
}


