#!/bin/bash
# curl tests for auth + rbac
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

# health
C=$(code http://localhost:4000/health); check "health" 200 "$C"

# signup
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"ct$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"Curl Test\",\"accept_terms\":true}")
check "signup" 201 "$C"

# signup with role -> 403
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"ct2$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"X\",\"role\":\"COMPANY\",\"accept_terms\":true}")
check "signup role blocked" 403 "$C"

# signup weak password -> 400
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"ct3$TS@demo.edu\",\"password\":\"123\",\"full_name\":\"X\",\"accept_terms\":true}")
check "signup weak password" 400 "$C"

# verify wrong otp -> 400
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"code\":\"000000\"}")
check "verify wrong otp" 400 "$C"

# verify correct otp (from server log)
sleep 1
OTP=$(grep -o "OTP for ct$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
C=$(code -c /tmp/ck.txt -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"code\":\"$OTP\"}")
check "verify correct otp" 200 "$C"
AT=$(field "d['data']['access_token']")

# me with token
C=$(code $BASE/auth/me -H "Authorization: Bearer $AT"); check "me with token" 200 "$C"

# me without token
C=$(code $BASE/auth/me); check "me without token" 401 "$C"

# signin wrong password
C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"password\":\"Wrong@1234\"}")
check "signin wrong password" 401 "$C"

# signin ok
C=$(code -c /tmp/ck2.txt -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"password\":\"Student@1234\"}")
check "signin ok" 200 "$C"

# refresh rotates
C=$(code -b /tmp/ck2.txt -c /tmp/ck3.txt -X POST $BASE/auth/refresh); check "refresh" 200 "$C"

# old cookie dead
C=$(code -b /tmp/ck2.txt -X POST $BASE/auth/refresh); check "old refresh cookie dead" 401 "$C"

# signout then refresh dead
curl -s -b /tmp/ck3.txt -X POST $BASE/auth/signout > /dev/null
C=$(code -b /tmp/ck3.txt -X POST $BASE/auth/refresh); check "refresh after signout" 401 "$C"

# super admin signin + invite dept
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"admin@placepath.local","password":"Admin@1234"}' > /tmp/resp.json
ADMIN=$(field "d['data']['access_token']")
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $ADMIN" -H 'Content-Type: application/json' -d "{\"email\":\"nd$TS@demo.edu\",\"role\":\"COLLEGE_DEPARTMENT\",\"college_code\":\"DEMO\"}")
check "super admin invites dept" 201 "$C"

# dept signin + invite company
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")
curl -s -X POST $BASE/dept/companies -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"name\":\"CurlAuthCo $TS\",\"sector\":\"IT\"}" > /tmp/resp.json
CID=$(field "d['data']['id']")
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"email\":\"hr$TS@company.example\",\"role\":\"COMPANY\",\"company_id\":\"$CID\"}")
check "dept invites company" 201 "$C"

# dept invites dept -> 403
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"email\":\"nd2$TS@demo.edu\",\"role\":\"COLLEGE_DEPARTMENT\"}")
check "dept cannot invite dept" 403 "$C"

# student invites -> 403
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $AT" -H 'Content-Type: application/json' -d "{\"email\":\"x$TS@company.example\",\"role\":\"COMPANY\",\"company_id\":\"$CID\"}")
check "student cannot invite" 403 "$C"

# accept invite (token from server log)
sleep 1
TOKEN=$(grep -o "Invite for hr$TS@company.example: /accept-invite?token=[a-f0-9]*" /tmp/v2-server.log | tail -1 | grep -o "token=[a-f0-9]*" | cut -d= -f2)
C=$(code -X POST $BASE/auth/accept-invite -H 'Content-Type: application/json' -d "{\"token\":\"$TOKEN\",\"password\":\"Company@1234\",\"full_name\":\"Curl HR\",\"accept_terms\":true}")
check "accept invite" 200 "$C"
ROLE=$(field "d['data']['user']['role']"); check "accepted role is COMPANY" "COMPANY" "$ROLE"

# accept same invite again -> 400
C=$(code -X POST $BASE/auth/accept-invite -H 'Content-Type: application/json' -d "{\"token\":\"$TOKEN\",\"password\":\"Company@1234\",\"full_name\":\"Curl HR\",\"accept_terms\":true}")
check "accept invite twice" 400 "$C"

# forgot + reset
C=$(code -X POST $BASE/auth/forgot-password -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\"}")
check "forgot password" 200 "$C"
sleep 1
ROTP=$(grep -o "OTP for ct$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
C=$(code -X POST $BASE/auth/reset-password -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"code\":\"$ROTP\",\"password\":\"NewPass@1234\"}")
check "reset password" 200 "$C"

# signin with new password
C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"ct$TS@demo.edu\",\"password\":\"NewPass@1234\"}")
check "signin with new password" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
