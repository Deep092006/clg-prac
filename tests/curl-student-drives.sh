#!/bin/bash
# curl proof: student drives with eligibility (P2.3 + P2.4)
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

# dept makes + publishes a drive
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")
curl -s $BASE/dept/companies -H "Authorization: Bearer $DEPT" > /tmp/resp.json
CID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/departments -H "Authorization: Bearer $DEPT" > /tmp/resp.json
DID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BID=$(field "d['data'][0]['id']")
DEADLINE=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
curl -s -X POST $BASE/dept/drives -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"company_id\":\"$CID\",\"title\":\"Student Curl $TS\",\"role_title\":\"SDE\",\"apply_deadline\":\"$DEADLINE\",\"min_cgpa\":7.5,\"department_ids\":[\"$DID\"],\"batch_ids\":[\"$BID\"]}" > /tmp/resp.json
DRIVE=$(field "d['data']['id']")
curl -s -X POST $BASE/dept/drives/$DRIVE/publish -H "Authorization: Bearer $DEPT" > /dev/null

# student signs up, fills profile with good cgpa
code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"sd$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"SD Test\",\"accept_terms\":true}" > /dev/null
sleep 1
OTP=$(grep -o "OTP for sd$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
curl -s -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"sd$TS@demo.edu\",\"code\":\"$OTP\"}" > /tmp/resp.json
AT=$(field "d['data']['access_token']")
curl -s -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"department_id\":\"$DID\",\"batch_id\":\"$BID\",\"cgpa\":8.4,\"active_backlogs\":0,\"tenth_percent\":90,\"twelfth_percent\":85}" > /dev/null

# student sees drive, eligible, can apply
C=$(code $BASE/student/drives/$DRIVE -H "Authorization: Bearer $AT"); check "get student drive" 200 "$C"
ELIG=$(field "d['data']['eligible']"); check "eligible true" "True" "$ELIG"
CAN=$(field "d['data']['can_apply']"); check "can apply true" "True" "$CAN"
IST=$(field "'IST' in d['data']['deadline_ist']"); check "deadline in IST" "True" "$IST"

# drop cgpa below cutoff -> not eligible, reason in words
curl -s -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"cgpa":6.5}' > /dev/null
code $BASE/student/drives/$DRIVE -H "Authorization: Bearer $AT" > /dev/null
ELIG2=$(field "d['data']['eligible']"); check "eligible false after cgpa drop" "False" "$ELIG2"
MSG=$(field "[r for r in d['data']['reasons'] if r['rule']=='CGPA'][0]['message']")
case "$MSG" in *"below"*) echo "PASS  reason in words"; PASS=$((PASS+1));; *) echo "FAIL  reason in words ($MSG)"; FAIL=$((FAIL+1));; esac

# list contains the drive
C=$(code $BASE/student/drives -H "Authorization: Bearer $AT"); check "list student drives" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
