#!/bin/bash
# curl proof: full placement lifecycle (Phase 4)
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

# dept + drive
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")
curl -s $BASE/dept/companies -H "Authorization: Bearer $DEPT" > /tmp/resp.json
CID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/departments -H "Authorization: Bearer $DEPT" > /tmp/resp.json
DID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BID=$(field "d['data'][0]['id']")
DEADLINE=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
curl -s -X POST $BASE/dept/drives -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"company_id\":\"$CID\",\"title\":\"Lifecycle $TS\",\"role_title\":\"SDE\",\"apply_deadline\":\"$DEADLINE\",\"min_cgpa\":7.5,\"department_ids\":[\"$DID\"],\"batch_ids\":[\"$BID\"]}" > /tmp/resp.json
DRIVE=$(field "d['data']['id']")
curl -s -X POST $BASE/dept/drives/$DRIVE/publish -H "Authorization: Bearer $DEPT" > /dev/null

# student applies
code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"lc$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"Lifecycle Test\",\"accept_terms\":true}" > /dev/null
sleep 1
OTP=$(grep -o "OTP for lc$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
curl -s -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"lc$TS@demo.edu\",\"code\":\"$OTP\"}" > /tmp/resp.json
AT=$(field "d['data']['access_token']")
curl -s -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"department_id\":\"$DID\",\"batch_id\":\"$BID\",\"cgpa\":8.4,\"active_backlogs\":0,\"tenth_percent\":90,\"twelfth_percent\":85}" > /dev/null
curl -s -X POST $BASE/student/resumes -H "Authorization: Bearer $AT" -F "resume=@/tmp/curl-resume.pdf;type=application/pdf" > /dev/null
C=$(code -X POST $BASE/student/drives/$DRIVE/apply -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"accept_drive_share":true}')
check "student applies" 201 "$C"
APP=$(field "d['data']['id']")

# dept shortlists, round, offer
C=$(code -X POST $BASE/dept/drives/$DRIVE/shortlist -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"application_ids\":[\"$APP\"]}")
check "shortlist" 200 "$C"
C=$(code -X POST $BASE/dept/drives/$DRIVE/rounds -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"name":"HR Round"}')
check "create round" 201 "$C"
ROUND=$(field "d['data']['id']")
C=$(code -X POST $BASE/dept/rounds/$ROUND/results -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"application_id\":\"$APP\",\"result\":\"PASS\",\"score\":88}")
check "round pass" 200 "$C"
C=$(code -X POST $BASE/dept/drives/$DRIVE/offers -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"application_id\":\"$APP\",\"package_lpa\":14,\"expires_in_days\":7}")
check "offer issued" 201 "$C"
OFFER=$(field "d['data']['id']")

# student accepts
C=$(code -X POST $BASE/student/offers/$OFFER/accept -H "Authorization: Bearer $AT")
check "offer accepted" 200 "$C"
STATUS=$(field "d['data']['status']"); check "status ACCEPTED" "ACCEPTED" "$STATUS"

# timeline + dashboard + export
C=$(code $BASE/student/applications/$APP -H "Authorization: Bearer $AT"); check "timeline" 200 "$C"
EVENTS=$(field "len(d['data']['timeline']) >= 4"); check "timeline has 4+ events" "True" "$EVENTS"
C=$(code $BASE/dept/dashboard -H "Authorization: Bearer $DEPT"); check "dept dashboard" 200 "$C"
C=$(curl -s -o /tmp/export.xlsx -w "%{http_code}" $BASE/dept/drives/$DRIVE/export/applicants.xlsx -H "Authorization: Bearer $DEPT")
check "excel export" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
