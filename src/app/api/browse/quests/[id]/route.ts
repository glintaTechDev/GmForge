import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    dbManager.initializePools();
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid quest ID' }, { status: 400 });
    }

    // Get quest details with chain information
    const questResult = await dbManager.query('mangos0',
      `SELECT 
        q.entry, q.Title as title, q.Details as details, q.Objectives as objectives, 
        q.OfferRewardText as offerrewardtext, q.RequestItemsText as requestitemstext, 
        q.EndText as endtext, q.QuestLevel as questlevel, q.MinLevel as minlevel, 
        q.QuestFlags as questflags, q.Type as type, 
        q.SuggestedPlayers as suggestedplayers, q.LimitTime as limittime,
        q.RewOrReqMoney as rewardreqmoney, q.RewMoneyMaxLevel as rewardmoney, 
        q.RewItemId1 as rewarditem1, q.RewItemId2 as rewarditem2,
        q.RewItemId3 as rewarditem3, q.RewItemId4 as rewarditem4,
        q.RewItemCount1 as rewardamount1, q.RewItemCount2 as rewardamount2,
        q.RewItemCount3 as rewardamount3, q.RewItemCount4 as rewardamount4,
        q.RewChoiceItemId1 as rewardchoiceitem1, q.RewChoiceItemId2 as rewardchoiceitem2,
        q.RewChoiceItemId3 as rewardchoiceitem3, q.RewChoiceItemId4 as rewardchoiceitem4,
        q.RewChoiceItemCount1 as rewardchoiceamount1, q.RewChoiceItemCount2 as rewardchoiceamount2,
        q.RewChoiceItemCount3 as rewardchoiceamount3, q.RewChoiceItemCount4 as rewardchoiceamount4,
        q.NextQuestInChain as nextquestinchain, q.PrevQuestId as prevquestid, 
        q.ExclusiveGroup as exclusivegroup,
        next_quest.Title as nextquestinchain_title,
        prev_quest.Title as prevquestid_title
      FROM quest_template q
      LEFT JOIN quest_template next_quest ON q.NextQuestInChain = next_quest.entry
      LEFT JOIN quest_template prev_quest ON q.PrevQuestId = prev_quest.entry
      WHERE q.entry = ?`,
      [id]
    );

    if (!questResult || questResult.length === 0) {
      return NextResponse.json({ error: 'Quest not found' }, { status: 404 });
    }

    return NextResponse.json(questResult[0]);
  } catch (error) {
    console.error('Error fetching quest detail:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}