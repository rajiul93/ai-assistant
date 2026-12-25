import { Suspense } from "react";
import { VocabularyView } from "@/components/vocabulary/vocabulary-view";
import { requireUser } from "@/lib/auth";
import { getVocabState, listAffixes, listNouns, listVerbs } from "@/server/actions/vocabulary";
import { hasPremium } from "@/server/premium";
import { can } from "@/server/roles";

export const metadata = { title: "Vocabulary — Medhabi BD" };

export default async function VocabularyPage() {
  const user = await requireUser();
  // Everyone reads the tables, ticks what they have learned (it moves to Done) and takes the exams; only staff add words.
  const [verbs, affixes, nouns, state, canEdit, premium] = await Promise.all([listVerbs(), listAffixes(), listNouns(), getVocabState(), can(user, "vocabulary"), hasPremium(user)]);
  return <Suspense><VocabularyView verbs={verbs} affixes={affixes} nouns={nouns} state={state} canEdit={canEdit} premium={premium} /></Suspense>;
}
