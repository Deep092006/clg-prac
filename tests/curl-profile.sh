#!/bin/bash
# curl proof: consents, profile, skills, terms gate
BASE=http://localhost:4000/api/v1
TS=$(date +%s)
PASS=0; FAIL=0

check() {
  local name="$1" want="$2" got="$3"
  if [ "$want" = "$got" ]; then echo "PASS  $name"; PASS=$((PASS+1));
  else echo "FAIL  $name (want $want, got $got)"; FAIL=$((FAIL+1)); fi
}

code() { curl -s -o /tmp/resp.json -w "%{http_code}" "$@"; }
field() { python3 -c "import json; d=json.load(open('/tmp/resp.json')); print(eval(\"$1\"))" 2>/dev/null; }

# signup + verify
code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"cp$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"Curl Profile\",\"accept_terms\":true}" > /dev/null
sleep 1
OTP=$(grep -o "OTP for cp$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
curl -s -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"cp$TS@demo.edu\",\"code\":\"$OTP\"}" > /tmp/resp.json
AT=$(field "d['data']['access_token']")

# empty profile
C=$(code $BASE/student/profile -H "Authorization: Bearer $AT"); check "get empty profile" 200 "$C"
MISSING=$(field "len(d['data']['missing_fields'])"); check "missing fields present" "9" "$MISSING"

# patch profile
C=$(code -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"roll_number\":\"CP$TS\",\"cgpa\":8.4,\"tenth_percent\":91,\"twelfth_percent\":88}")
check "patch profile" 200 "$C"
VER=$(field "d['data']['verification']['CGPA']"); check "cgpa unverified" "UNVERIFIED" "$VER"

# bad cgpa
C=$(code -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"cgpa":99}')
check "cgpa 99 rejected" 400 "$C"

# masters + skills
C=$(code $BASE/masters/skills -H "Authorization: Bearer $AT"); check "list skills" 200 "$C"
SKILL=$(field "d['data'][0]['id']")
C=$(code -X PUT $BASE/student/skills -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"skill_ids\":[\"$SKILL\"]}")
check "set skills" 200 "$C"

# fake skill
C=$(code -X PUT $BASE/student/skills -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"skill_ids":["00000000-0000-7000-8000-000000000000"]}')
check "fake skill rejected" 400 "$C"

# dept publishes new terms -> gate blocks
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")
C=$(code -X POST $BASE/dept/consent-texts -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"type":"TERMS","body":"Curl test terms update. Please accept the new version to continue."}')
check "dept publishes terms" 201 "$C"

C=$(code $BASE/student/profile -H "Authorization: Bearer $AT"); check "gate blocks profile" 403 "$C"
CODE2=$(field "d['error']['code']"); check "gate error code" "TERMS_ACCEPTANCE_REQUIRED" "$CODE2"

# accept new terms -> gate opens
curl -s "$BASE/consent-texts/current?college_code=DEMO" > /tmp/resp.json
IDS=$(python3 -c "import json; d=json.load(open('/tmp/resp.json')); print(json.dumps([t['id'] for t in d['data'] if t['type']!='DRIVE_SHARE']))")
C=$(code -X POST $BASE/consents/accept -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"consent_text_ids\":$IDS}")
check "accept new terms" 200 "$C"

C=$(code $BASE/student/profile -H "Authorization: Bearer $AT"); check "gate opens again" 200 "$C"

# dept re-accepts too (so dept stays usable)
curl -s -X POST $BASE/consents/accept -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"consent_text_ids\":$IDS}" > /dev/null

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
