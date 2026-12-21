import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input as Record<string, unknown>;
  const { userId, teamId, type, minutes } = input ?? {};
  if (!isObjectId(userId) || !isObjectId(teamId) || typeof type !== 'string' || !type.trim() ||
      typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'A valid userId, teamId, type, and at least one minute are required');
  }
  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input as Record<string, unknown>;
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const mascot = typeof input?.mascot === 'string' ? input.mascot.trim() : '';
  if (!name) throw httpError(400, 'Team name is required');
  if (!mascot) throw httpError(400, 'Team mascot is required');

  if (input?.members !== undefined && !Array.isArray(input.members)) {
    throw httpError(400, 'Team members must be an array of user IDs');
  }
  const memberIds = Array.isArray(input?.members) ? input.members : [];
  if (memberIds.some((member) => !isObjectId(member))) {
    throw httpError(400, 'Team members must be valid user IDs');
  }
  if (memberIds.length) {
    const members = await User.find({ _id: { $in: memberIds } }).select('_id');
    if (members.length !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }

  const team = await Team.create({ name, mascot, members: memberIds });
  for (const memberId of memberIds) {
    await User.updateOne({ _id: memberId }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  const teams = await Team.find().lean();
  const leaderboard = teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return leaderboard;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase().trim() });
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const focus = recentActivity?.type === 'run'
    ? 'endurance'
    : user.fitnessGoal;
  let suggestions = await Workout.find({ focus }).lean();
  if (!suggestions.length) suggestions = await Workout.find({ focus: user.fitnessGoal }).lean();
  if (!suggestions.length) suggestions = await Workout.find().limit(1).lean();

  return suggestions.map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Matched to your recent ${recentActivity.type} activity and ${focus} focus`
      : `Matched to your ${focus} fitness goal`,
  }));
}

export { User };
