#!/usr/bin/env bash
# Rebuilds agents/02-writer.md, GROK-BOT.md and the skill zip from skill-source/ and build/
set -euo pipefail
cd "$(dirname "$0")/.."
S=skill-source
{ cat build/writer-head.md
  sed '1,/^---$/{/^---$/!d};1,4{/^---$/d}' $S/voice.md | sed '/^## Workflow/,/^## Proven hooks/{/^## Proven hooks/!d}' | sed 's/^# fort1kkk writer/## CORE RULES/'
  echo; echo "---"; echo; sed 's/^# Styles/# STYLES/' $S/references/styles.md
  echo; echo "---"; echo; sed 's/^# Hooks/# HOOKS/' $S/references/hooks.md
  echo; echo "---"; echo; sed -e 's/^# Reach rules/# REACH RULES/' -e 's/the catch/the risk/g; s/The catch/The risk/g' -e 's/(already a rule in SKILL.md, this is why)/(this is why the Quote rule exists)/' $S/references/reach-rules.md
  echo; echo "---"; echo; sed "s/^# Examples (author.s own posts)/# EXAMPLES (the author's own posts, for voice only)/" $S/references/examples.md
} > agents/02-writer.md
sed -i -e 's/override hooks\.md/override the HOOKS section/' -e 's/(see hooks\.md)/(see HOOKS)/' -e 's/(see reach-rules\.md)/(see REACH RULES)/' -e 's/hook in hooks\.md/hook in HOOKS/' agents/02-writer.md
sed -i 's/^- Weekly article: headline + Market Playbook body + 2-3 quote posts to boost it, each with a different hook$/&\n/' agents/02-writer.md
{ cat build/master-head.md
  for f in agents/0*.md; do echo; head -1 "$f"; echo; awk 'f{print} /^---$/ && !f {f=1}' "$f"; echo; echo "---"; done
  echo; echo "# END OF MASTER INSTRUCTIONS"
} > GROK-BOT.md
sed -i 's/^# AGENT 02: WRITER (fort1kkk Writer skill)$/# AGENT 02: WRITER (fort1kkk Writer skill, full)/' GROK-BOT.md
a=$(grep -n "^# AGENT 02: WRITER" GROK-BOT.md | cut -d: -f1); b=$(grep -n "^# AGENT 03" GROK-BOT.md | cut -d: -f1)
sed -i -E "${a},${b}s/^# (THE FORT1KKK WRITER SKILL.*|STYLES|HOOKS|REACH RULES|EXAMPLES.*)$/# AGENT 02 WRITER SKILL: \1/" GROK-BOT.md
T=$(mktemp -d); mkdir -p "$T/fort1kkk-writer"; cp $S/voice.md "$T/fort1kkk-writer/SKILL.md"; cp -r $S/references "$T/fort1kkk-writer/"
SC=$(ls -d /root/.claude/skills/synced/*/skill-creator 2>/dev/null | head -1); if [ -n "$SC" ]; then (cd "$SC" && python3 -m scripts.package_skill "$T/fort1kkk-writer" "$T" >/dev/null) && cp "$T/fort1kkk-writer.skill" .; else (cd "$T" && zip -qr - fort1kkk-writer) > fort1kkk-writer.skill; fi; rm -rf "$T"
echo "built: agents/02-writer.md, GROK-BOT.md, fort1kkk-writer.skill"
