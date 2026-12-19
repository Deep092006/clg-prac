#!/bin/bash
# curl proof: resume upload + apply flow (Phase 3)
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

# dept publishes a drive
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")
curl -s $BASE/dept/companies -H "Authorization: Bearer $DEPT" > /tmp/resp.json
CID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/departments -H "Authorization: Bearer $DEPT" > /tmp/resp.json
DID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BID=$(field "d['data'][0]['id']")
DEADLINE=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
curl -s -X POST $BASE/dept/drives -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"company_id\":\"$CID\",\"title\":\"Apply Curl $TS\",\"role_title\":\"SDE\",\"apply_deadline\":\"$DEADLINE\",\"min_cgpa\":7.5,\"department_ids\":[\"$DID\"],\"batch_ids\":[\"$BID\"]}" > /tmp/resp.json
DRIVE=$(field "d['data']['id']")
curl -s -X POST $BASE/dept/drives/$DRIVE/publish -H "Authorization: Bearer $DEPT" > /dev/null

# student: signup, profile, resume, apply
code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"ap$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"Apply Curl\",\"accept_terms\":true}" > /dev/null
sleep 1
OTP=$(grep -o "OTP for ap$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
curl -s -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"ap$TS@demo.edu\",\"code\":\"$OTP\"}" > /tmp/resp.json
AT=$(field "d['data']['access_token']")
curl -s -X PATCH $BASE/student/profile -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"department_id\":\"$DID\",\"batch_id\":\"$BID\",\"cgpa\":8.4,\"active_backlogs\":0,\"tenth_percent\":90,\"twelfth_percent\":85}" > /dev/null

# apply before resume -> 400
C=$(code -X POST $BASE/student/drives/$DRIVE/apply -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"accept_drive_share":true}')
check "apply without resume blocked" 400 "$C"

# upload resume
C=$(code -X POST $BASE/student/resumes -H "Authorization: Bearer $AT" -F "resume=@/tmp/curl-resume.pdf;type=application/pdf")
check "upload resume" 201 "$C"
CHARS=$(field "d['data']['text_chars'] > 0"); check "text extracted" "True" "$CHARS"

# apply now
C=$(code -X POST $BASE/student/drives/$DRIVE/apply -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"accept_drive_share":true}')
check "apply succeeds" 201 "$C"
APP=$(field "d['data']['id']")

# apply again -> same application
C=$(code -X POST $BASE/student/drives/$DRIVE/apply -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d '{"accept_drive_share":true}')
check "apply twice same" 200 "$C"
APP2=$(field "d['data']['id']"); check "same application id" "$APP" "$APP2"

# timeline + notification + home
C=$(code $BASE/student/applications/$APP -H "Authorization: Bearer $AT"); check "application detail" 200 "$C"
C=$(code $BASE/notifications -H "Authorization: Bearer $AT"); check "notifications" 200 "$C"
UNREAD=$(field "d['data']['unread_count'] >= 1"); check "unread notification" "True" "$UNREAD"
C=$(code $BASE/student/home -H "Authorization: Bearer $AT"); check "student home" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
