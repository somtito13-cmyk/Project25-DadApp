// DadApp — Portfolio Service
// Aggregates user progress, endorsements, session logs into a shareable portfolio
import { supabase } from './supabase';
import { MERGED_SKILL_TREES as SKILL_TREES, BADGES } from '../data/index';

// ─── Level Title Logic ───

function getLevelTitle(level) {
  if (level >= 10) return 'OG Dad';
  if (level >= 7) return 'Craftsman';
  if (level >= 4) return 'Journeyman';
  return 'Apprentice';
}

// ─── Portfolio Data ───

/**
 * Aggregates all user progress into a single portfolio object:
 * completed lessons (with tree info), earned badges, XP/level, streak,
 * mentor endorsements, and session logs.
 */
export async function getPortfolioData(userId) {
  if (!userId) throw new Error('userId is required');

  // Fetch progress, endorsements, and session logs in parallel
  const [progress, endorsements, sessionLogs, profile] = await Promise.all([
    getProgressData(userId),
    getMentorEndorsements(userId),
    getSessionLogs(userId),
    getProfileData(userId),
  ]);

  // Build completed lessons with tree context
  const completedLessons = [];
  for (const tree of SKILL_TREES) {
    for (const lesson of tree.lessons) {
      if (progress.completed_lessons.includes(lesson.id)) {
        completedLessons.push({
          id: lesson.id,
          title: lesson.title,
          subtitle: lesson.subtitle,
          xp: lesson.xp,
          treeId: tree.id,
          treeTitle: tree.title,
          treeColor: tree.color,
          treeIcon: tree.icon,
        });
      }
    }
  }

  // Group by tree
  const completedByTree = {};
  for (const lesson of completedLessons) {
    if (!completedByTree[lesson.treeId]) {
      completedByTree[lesson.treeId] = {
        treeId: lesson.treeId,
        treeTitle: lesson.treeTitle,
        treeColor: lesson.treeColor,
        treeIcon: lesson.treeIcon,
        lessons: [],
        totalLessons: SKILL_TREES.find((t) => t.id === lesson.treeId)?.lessons.length || 0,
      };
    }
    completedByTree[lesson.treeId].lessons.push(lesson);
  }

  // Calculate earned badges
  const earnedBadges = BADGES.filter((badge) => {
    if (badge.id === 'first-lesson') return progress.completed_lessons.length > 0;
    if (badge.id === 'budget-boss') {
      const tree = SKILL_TREES.find((t) => t.id === 'financial');
      return tree?.lessons.every((l) => progress.completed_lessons.includes(l.id));
    }
    if (badge.id === 'handy-man') {
      const tree = SKILL_TREES.find((t) => t.id === 'fixit');
      return tree?.lessons.every((l) => progress.completed_lessons.includes(l.id));
    }
    if (badge.id === 'adulting-pro') {
      const tree = SKILL_TREES.find((t) => t.id === 'adulting');
      return tree?.lessons.every((l) => progress.completed_lessons.includes(l.id));
    }
    if (badge.id === 'week-streak') return progress.streak_longest >= 7;
    if (badge.requiredXP > 0) return progress.xp >= badge.requiredXP;
    return false;
  });

  // Total hours from session logs
  const totalHours = sessionLogs.reduce((sum, log) => sum + (log.duration_hours || 0), 0);

  return {
    userId,
    name: profile?.full_name || 'Student',
    avatarUrl: profile?.avatar_url || null,
    level: progress.level || 1,
    levelTitle: getLevelTitle(progress.level || 1),
    xp: progress.xp || 0,
    streakCurrent: progress.streak_current || 0,
    streakLongest: progress.streak_longest || 0,
    completedLessons,
    completedByTree: Object.values(completedByTree),
    totalLessonsAvailable: SKILL_TREES.reduce((sum, t) => sum + t.lessons.length, 0),
    earnedBadges,
    totalBadgesAvailable: BADGES.length,
    endorsements,
    sessionLogs,
    totalHours: Math.round(totalHours * 10) / 10,
    totalSessions: sessionLogs.length,
    generatedAt: new Date().toISOString(),
  };
}

// ─── Progress Helper ───

async function getProgressData(userId) {
  try {
    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch {
    return {
      completed_lessons: [],
      xp: 0,
      level: 1,
      streak_current: 0,
      streak_longest: 0,
    };
  }
}

// ─── Profile Helper ───

async function getProfileData(userId) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('full_name, avatar_url')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch {
    return null;
  }
}

// ─── Mentor Endorsements ───

/**
 * Get all endorsements for a youth from mentors.
 * Each endorsement includes mentor name, skill endorsed, comment, and date.
 */
export async function getMentorEndorsements(userId) {
  try {
    const { data, error } = await supabase
      .from('mentor_endorsements')
      .select(`
        id,
        skill,
        comment,
        created_at,
        mentor:profiles!mentor_id(id, full_name, avatar_url)
      `)
      .eq('youth_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('getMentorEndorsements error:', err);
    return [];
  }
}

/**
 * Mentor endorses a youth's skill.
 * Creates a record in mentor_endorsements table.
 */
export async function addEndorsement(mentorId, youthId, skill, comment = '') {
  const { data, error } = await supabase
    .from('mentor_endorsements')
    .insert({
      mentor_id: mentorId,
      youth_id: youthId,
      skill,
      comment: comment.trim(),
      created_at: new Date().toISOString(),
    })
    .select(`
      id,
      skill,
      comment,
      created_at,
      mentor:profiles!mentor_id(id, full_name, avatar_url)
    `)
    .single();

  if (error) {
    console.warn('addEndorsement error:', error);
    throw error;
  }

  return data;
}

// ─── Session Logs ───

/**
 * Get all mentor session logs for a user (as youth).
 */
export async function getSessionLogs(userId) {
  try {
    const { data, error } = await supabase
      .from('session_logs')
      .select(`
        id,
        mentor_id,
        youth_id,
        date,
        duration_hours,
        skills_covered,
        notes,
        created_at,
        mentor:profiles!mentor_id(id, full_name, avatar_url)
      `)
      .eq('youth_id', userId)
      .order('date', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('getSessionLogs error:', err);
    return [];
  }
}

/**
 * Mentor logs a session with a youth.
 * data: { date, duration_hours, skills_covered: string[], notes }
 */
export async function addSessionLog(mentorId, youthId, data) {
  const { data: result, error } = await supabase
    .from('session_logs')
    .insert({
      mentor_id: mentorId,
      youth_id: youthId,
      date: data.date,
      duration_hours: data.duration_hours,
      skills_covered: data.skills_covered || [],
      notes: (data.notes || '').trim(),
      created_at: new Date().toISOString(),
    })
    .select(`
      id,
      mentor_id,
      youth_id,
      date,
      duration_hours,
      skills_covered,
      notes,
      created_at,
      mentor:profiles!mentor_id(id, full_name, avatar_url)
    `)
    .single();

  if (error) {
    console.warn('addSessionLog error:', error);
    throw error;
  }

  return result;
}

// ─── HTML Portfolio Generation ───

/**
 * Generates a self-contained HTML string for the portfolio.
 * Professional dark theme matching the app. Can be opened in WebView
 * for printing/saving as PDF.
 */
export function generatePortfolioHTML(portfolioData) {
  const {
    name,
    level,
    levelTitle,
    xp,
    streakLongest,
    completedLessons,
    completedByTree,
    totalLessonsAvailable,
    earnedBadges,
    endorsements,
    sessionLogs,
    totalHours,
    totalSessions,
    generatedAt,
  } = portfolioData;

  const formattedDate = new Date(generatedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Badge icon map for HTML (using simple text symbols)
  const badgeSymbols = {
    'footsteps-outline': '\u{1F463}',
    'trending-up-outline': '\u{1F4C8}',
    'hammer-outline': '\u{1F528}',
    'school-outline': '\u{1F393}',
    'flame-outline': '\u{1F525}',
    'star-outline': '\u{2B50}',
    'trophy-outline': '\u{1F3C6}',
    'medal-outline': '\u{1F3C5}',
  };

  const treeColorMap = {
    financial: '#10B981',
    fixit: '#F59E0B',
    adulting: '#6366F1',
  };

  const skillsHTML = completedByTree.map((tree) => `
    <div class="tree-group">
      <div class="tree-header">
        <span class="tree-dot" style="background:${tree.treeColor}"></span>
        <span class="tree-title">${tree.treeTitle}</span>
        <span class="tree-count">${tree.lessons.length}/${tree.totalLessons}</span>
      </div>
      <div class="tree-lessons">
        ${tree.lessons.map((l) => `
          <div class="lesson-row">
            <span class="check">&#10003;</span>
            <span class="lesson-name">${l.title}</span>
            <span class="lesson-xp">+${l.xp} XP</span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  const badgesHTML = earnedBadges.map((badge) => `
    <div class="badge-card">
      <div class="badge-icon">${badgeSymbols[badge.icon] || '\u{1F31F}'}</div>
      <div class="badge-name">${badge.title}</div>
      <div class="badge-desc">${badge.description}</div>
    </div>
  `).join('');

  const endorsementsHTML = endorsements.length > 0
    ? endorsements.map((e) => `
      <div class="endorsement-card">
        <div class="endorsement-header">
          <span class="endorsement-mentor">${e.mentor?.full_name || 'Mentor'}</span>
          <span class="endorsement-skill">${e.skill}</span>
        </div>
        <div class="endorsement-comment">"${e.comment}"</div>
        <div class="endorsement-date">${new Date(e.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
      </div>
    `).join('')
    : '<p class="empty-text">No endorsements yet</p>';

  const sessionsHTML = sessionLogs.length > 0
    ? sessionLogs.slice(0, 10).map((s) => `
      <div class="session-row">
        <div class="session-info">
          <span class="session-mentor">${s.mentor?.full_name || 'Mentor'}</span>
          <span class="session-date">${new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <div class="session-details">
          <span class="session-duration">${s.duration_hours}h</span>
          ${(s.skills_covered || []).map((sk) => `<span class="session-chip">${sk}</span>`).join('')}
        </div>
      </div>
    `).join('')
    : '<p class="empty-text">No sessions logged yet</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name}'s Life Skills Portfolio — DadApp</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #0F172A;
      color: #F8FAFC;
      line-height: 1.5;
      padding: 32px;
      max-width: 800px;
      margin: 0 auto;
    }

    @media print {
      body { background: #0F172A; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }

    .header {
      text-align: center;
      padding: 40px 0;
      border-bottom: 1px solid #334155;
      margin-bottom: 32px;
    }

    .header .app-name {
      font-size: 12px;
      font-weight: 600;
      color: #2563EB;
      text-transform: uppercase;
      letter-spacing: 2px;
      margin-bottom: 16px;
    }

    .header .name {
      font-size: 36px;
      font-weight: 800;
      margin-bottom: 8px;
    }

    .header .title-badge {
      display: inline-block;
      background: rgba(245, 158, 11, 0.15);
      color: #F59E0B;
      padding: 4px 20px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .header .level-xp {
      color: #94A3B8;
      font-size: 14px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 40px;
    }

    .stat-box {
      background: #1E293B;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 16px;
      text-align: center;
    }

    .stat-box .stat-number {
      font-size: 24px;
      font-weight: 700;
      color: #F8FAFC;
    }

    .stat-box .stat-label {
      font-size: 11px;
      color: #64748B;
      margin-top: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .section { margin-bottom: 36px; }

    .section-title {
      font-size: 18px;
      font-weight: 700;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #334155;
    }

    .tree-group { margin-bottom: 20px; }

    .tree-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .tree-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
    }

    .tree-title {
      font-size: 15px;
      font-weight: 600;
    }

    .tree-count {
      color: #64748B;
      font-size: 13px;
      margin-left: auto;
    }

    .tree-lessons { padding-left: 18px; }

    .lesson-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 0;
      font-size: 14px;
    }

    .check {
      color: #10B981;
      font-weight: 700;
      font-size: 14px;
    }

    .lesson-name { flex: 1; color: #F8FAFC; }

    .lesson-xp {
      color: #10B981;
      font-size: 12px;
      font-weight: 600;
    }

    .badge-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }

    .badge-card {
      background: #1E293B;
      border: 1px solid rgba(245, 158, 11, 0.2);
      border-radius: 12px;
      padding: 16px;
      text-align: center;
    }

    .badge-icon { font-size: 28px; margin-bottom: 6px; }
    .badge-name { font-size: 13px; font-weight: 600; }
    .badge-desc { font-size: 11px; color: #64748B; margin-top: 2px; }

    .endorsement-card {
      background: #1E293B;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 12px;
    }

    .endorsement-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .endorsement-mentor { font-weight: 600; font-size: 14px; }

    .endorsement-skill {
      background: rgba(37, 99, 235, 0.15);
      color: #2563EB;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
    }

    .endorsement-comment {
      font-size: 14px;
      color: #94A3B8;
      font-style: italic;
      margin-bottom: 6px;
    }

    .endorsement-date { font-size: 12px; color: #64748B; }

    .session-row {
      background: #1E293B;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 12px 16px;
      margin-bottom: 8px;
    }

    .session-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    .session-mentor { font-weight: 600; font-size: 14px; }
    .session-date { font-size: 13px; color: #64748B; }

    .session-details {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .session-duration {
      font-size: 13px;
      font-weight: 600;
      color: #10B981;
    }

    .session-chip {
      background: #334155;
      color: #94A3B8;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
    }

    .empty-text { color: #64748B; font-size: 14px; font-style: italic; }

    .footer {
      text-align: center;
      padding-top: 32px;
      border-top: 1px solid #334155;
      margin-top: 40px;
    }

    .footer .generated {
      font-size: 12px;
      color: #64748B;
    }

    .footer .app-logo {
      font-size: 14px;
      font-weight: 700;
      color: #2563EB;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="app-name">DadApp Life Skills Portfolio</div>
    <div class="name">${escapeHTML(name)}</div>
    <div class="title-badge">${levelTitle}</div>
    <div class="level-xp">Level ${level} &middot; ${xp.toLocaleString()} XP</div>
  </div>

  <div class="stats-grid">
    <div class="stat-box">
      <div class="stat-number">${completedLessons.length}</div>
      <div class="stat-label">Lessons</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">${earnedBadges.length}</div>
      <div class="stat-label">Badges</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">${totalHours}</div>
      <div class="stat-label">Hours</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">${streakLongest}</div>
      <div class="stat-label">Best Streak</div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Skills Completed</div>
    ${skillsHTML || '<p class="empty-text">No skills completed yet</p>'}
  </div>

  <div class="section">
    <div class="section-title">Badges Earned</div>
    ${badgesHTML ? `<div class="badge-grid">${badgesHTML}</div>` : '<p class="empty-text">No badges earned yet</p>'}
  </div>

  <div class="section">
    <div class="section-title">Mentor Endorsements</div>
    ${endorsementsHTML}
  </div>

  <div class="section">
    <div class="section-title">Session History</div>
    ${sessionsHTML}
  </div>

  <div class="footer">
    <div class="generated">Generated ${formattedDate}</div>
    <div class="app-logo">DadApp</div>
  </div>
</body>
</html>`;
}

// ─── Utility ───

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
