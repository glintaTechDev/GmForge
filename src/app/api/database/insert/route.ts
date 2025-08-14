import { NextRequest, NextResponse } from 'next/server';
import { dbManager } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    dbManager.initializePools();
    const { type, data, sql } = await request.json();

    if (!type || !data || !sql) {
      return NextResponse.json(
        { error: 'Type, data, and SQL are required' },
        { status: 400 }
      );
    }

    // Execute the SQL insertion
    if (Array.isArray(data)) {
      // Handle quest chains - execute multiple SQL statements
      const sqlStatements = sql.split('\n\n').filter((statement: string) => statement.trim());
      const results = [];
      
      for (const statement of sqlStatements) {
        if (statement.trim()) {
          const result = await dbManager.query('mangos0', statement);
          results.push(result);
        }
      }
      
      return NextResponse.json({
        success: true,
        message: `Successfully inserted ${data.length} ${type}s into database`,
        results: results
      });
    } else {
      // Handle single items
      const result = await dbManager.query('mangos0', sql);
      
      return NextResponse.json({
        success: true,
        message: `Successfully inserted ${type} into database`,
        result: result
      });
    }
  } catch (error) {
    console.error('Database insertion error:', error);
    
    // Check for common MySQL errors
    if (error instanceof Error) {
      if (error.message.includes('Duplicate entry')) {
        return NextResponse.json(
          { error: 'Entry with this ID already exists in database' },
          { status: 409 }
        );
      }
      if (error.message.includes('Unknown column')) {
        return NextResponse.json(
          { error: 'Database schema mismatch - column not found' },
          { status: 400 }
        );
      }
      if (error.message.includes('Table') && error.message.includes("doesn't exist")) {
        return NextResponse.json(
          { error: 'Database table not found' },
          { status: 400 }
        );
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to insert into database: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
