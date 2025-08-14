import { NextResponse } from 'next/server';
import { ollamaClient } from '@/lib/ollama';
import { sqlGenerator } from '@/lib/sql-generator';

export async function POST(request: Request) {
  try {
    const { type, context, requirements, model = 'llama3.2' } = await request.json();
    
    console.log('Generation request received:', { type, requirements: requirements?.substring(0, 100), model });

    if (!type || !requirements) {
      return NextResponse.json(
        { error: 'Type and requirements are required' },
        { status: 400 }
      );
    }

    if (!['item', 'quest', 'quest-chain', 'npc'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type. Must be item, quest, quest-chain, or npc' },
        { status: 400 }
      );
    }

    // Fetch next available entry IDs from database
    console.log('Fetching next available entry IDs...');
    const nextIdsResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/database/next-ids`);
    
    if (!nextIdsResponse.ok) {
      throw new Error('Failed to fetch next available entry IDs');
    }
    
    const { nextIds } = await nextIdsResponse.json();
    console.log('Retrieved next IDs:', nextIds);

    let generatedData;
    let sql;

    switch (type) {
      case 'item':
        generatedData = await ollamaClient.generateItem(context, requirements, model, nextIds.item);
        sql = sqlGenerator.generateItemSQL(generatedData);
        break;
      case 'quest':
        generatedData = await ollamaClient.generateQuest(context, requirements, model, nextIds.quest);
        sql = sqlGenerator.generateQuestSQL(generatedData);
        break;
      case 'quest-chain':
        generatedData = await ollamaClient.generateQuestChain(context, requirements, model, nextIds.quest);
        sql = generatedData.map((quest: any) => sqlGenerator.generateQuestSQL(quest)).join('\n\n');
        break;
      case 'npc':
        generatedData = await ollamaClient.generateNPC(context, requirements, model, nextIds.npc);
        sql = sqlGenerator.generateNPCSQL(generatedData);
        break;
      default:
        return NextResponse.json(
          { error: 'Unsupported content type' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      type,
      data: generatedData,
      sql,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('AI generation error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate content' },
      { status: 500 }
    );
  }
}
