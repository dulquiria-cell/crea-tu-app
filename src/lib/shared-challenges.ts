import { supabase } from "@/integrations/supabase/client";
import type { ChallengeType } from "./challenges";

export type SharedChallengeRow = {
  id: string;
  creator_id: string;
  creator_name: string;
  opponent_id: string;
  opponent_name: string;
  type: ChallengeType;
  days: number;
  prize: string;
  status: "pending" | "accepted" | "rejected";
  accepted_at: string | null;
  creator_score: number;
  opponent_score: number;
};

type GenericQuery = {
  select: (cols: string) => {
    or: (filter: string) => Promise<{ data: SharedChallengeRow[] | null; error: unknown }>;
    eq: (col: string, val: string) => {
      eq: (col2: string, val2: string) => Promise<{ data: SharedChallengeRow[] | null; error: unknown }>;
    };
  };
  insert: (row: Record<string, unknown>) => {
    select: (cols: string) => {
      single: () => Promise<{ data: SharedChallengeRow | null; error: unknown }>;
    };
  };
  update: (patch: Record<string, unknown>) => {
    eq: (col: string, val: string) => Promise<{ error: unknown }>;
  };
  delete: () => {
    eq: (col: string, val: string) => Promise<{ error: unknown }>;
    or: (filter: string) => Promise<{ error: unknown }>;
  };
};

const table = () => (supabase.from as unknown as (name: string) => GenericQuery)("challenges");

export const isUuid = (v?: string | null): v is string =>
  Boolean(v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v));

export async function fetchMyChallenges(userId: string): Promise<SharedChallengeRow[]> {
  try {
    const { data, error } = await table()
      .select("*")
      .or(`creator_id.eq.${userId},opponent_id.eq.${userId}`);
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function fetchPendingInvites(userId: string): Promise<SharedChallengeRow[]> {
  try {
    const { data, error } = await table()
      .select("*")
      .eq("opponent_id", userId)
      .eq("status", "pending");
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function createSharedChallenge(input: {
  creatorId: string;
  creatorName: string;
  opponentId: string;
  opponentName: string;
  type: ChallengeType;
  days: number;
  prize: string;
}): Promise<SharedChallengeRow | null> {
  try {
    const { data, error } = await table()
      .insert({
        creator_id: input.creatorId,
        creator_name: input.creatorName || "Amigo",
        opponent_id: input.opponentId,
        opponent_name: input.opponentName || "Amigo",
        type: input.type,
        days: input.days,
        prize: input.prize,
        status: "pending",
        accepted_at: null,
        creator_score: 0,
        opponent_score: 0,
      })
      .select("*")
      .single();
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function respondSharedChallenge(
  id: string,
  accept: boolean,
  acceptedAt: string,
): Promise<boolean> {
  try {
    const patch = accept
      ? { status: "accepted", accepted_at: acceptedAt, creator_score: 0, opponent_score: 0 }
      : { status: "rejected" };
    const { error } = await table().update(patch).eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

export async function updateChallengeScore(
  id: string,
  isCreator: boolean,
  score: number,
): Promise<void> {
  try {
    const patch = isCreator ? { creator_score: score } : { opponent_score: score };
    await table().update(patch).eq("id", id);
  } catch {
    // Ignore transient sync failures
  }
}

export async function deleteSharedChallenge(id: string): Promise<void> {
  try {
    await table().delete().eq("id", id);
  } catch {
    // Ignore if already deleted or table missing
  }
}

export async function deleteSharedChallengesWithFriend(userId: string, friendId: string): Promise<void> {
  try {
    await table()
      .delete()
      .or(`and(creator_id.eq.${userId},opponent_id.eq.${friendId}),and(creator_id.eq.${friendId},opponent_id.eq.${userId})`);
  } catch {
    // Ignore if table missing
  }
}
