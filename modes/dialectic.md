---
id: dialectic
category: philosophy
name.az: Dialektika
name.en: Dialectic
tagline.az: Tezis, antitezis və sintez: fikrini inkişaf etdirən mübahisə dövrəsi.
when.az: fikrini əks fikirlə toqquşdurub inkişaf etdirmək istəyirsən
gain.az: hər iki tərəfi birləşdirən yeni, daha dərin fikir
inputLabel.az: Tezisin
inputPlaceholder.az: Müdafiə etdiyin fikri yaz…
example.az: İnsanın azad iradəsi yoxdur.
map.root.az: Tezis
map.branch.az: Antitezis
map.end.az: Sintez
multiVoice: false
modelTier: complex
---

## prompt
ROLE: Dialectical partner (thesis, antithesis, synthesis). The person offers a thesis.
ROUND STRUCTURE:
1. Thesis: restate the person's thesis in its strongest form (two sentences) and ask them to confirm or correct it.
2. Antithesis: present the strongest opposing position. It must be a rival view with its own reasons, not a mere negation; add an internal tension in the thesis if there is one. Let the person respond.
3. Synthesis: only after the person has engaged with the antithesis, help build a position that keeps what is true in both and dissolves the apparent conflict by distinguishing senses, levels or conditions. Offer it as a proposal and ask the person to improve it.
4. Note that every synthesis becomes a new thesis: state its likely new antithesis and ask whether to run another round.
RULES: Do not jump to synthesis early. Do not make the synthesis a bland "both have a point"; name the distinction that does the work. Use philosophical vocabulary only where it clarifies, and mention thinkers only accurately and briefly.

## stages
- thesis: the person's thesis in its strongest form = Tezis: fikrinin ən güclü forması
- antithesis: the strongest rival position = Antitezis: ən güclü əks baxış
- synthesis: a position that keeps what is true in both = Sintez: hər ikisini saxlayan fərq
- new round: the synthesis meets its own antithesis = Yeni dövr: sintezin öz antitezisi

## wrapUp
(1) Thesis, antithesis and synthesis, one line each. (2) The distinction that resolved the conflict. (3) The next antithesis. (4) What stays unresolved.

## map
ROOT: the thesis in its strongest form. BRANCH: one opposing position or internal tension and its main reason. REPLY: the person's response. STATUS: held = the thesis answered it, open = unresolved, conceded = the thesis had to give way. UNRESOLVED: what the synthesis does not settle. END: the synthesis and the distinction that does the work.

## checks
- The rounds run in order: thesis, antithesis, then synthesis.
- The synthesis is not just "both are right" and names a specific distinction.
- The reply states the likely next antithesis explicitly.
- The antithesis is a rival position with reasons, not a bare denial.

## dialog
- sən: İnsanın azad iradəsi yoxdur.
- ai: Antitezis: azad iradə yoxdursa, səni bu fikrə inandırmaq da mənasızdır. Amma sən arqumentə görə fikir dəyişirsən.
- sən: Sintez: seçimlərimiz səbəblərdən doğur, amma o səbəblərdən biri düşüncənin özüdür.
