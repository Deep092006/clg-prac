#!/bin/bash
# error handling tests: wrong data, bad input, edge cases
BASE=http://localhost:4000/api/v1
TS=$(date +%s)
PASS=0; FAIL=0

check() {
  local name="$1" want="$2" got="$3"
  if [ "$want" = "$got" ]; then echo "PASS  $name"; PASS=$((PASS+1));
  else echo "FAIL  $name (want $want, got $got)"; FAIL=$((FAIL+1)); fi
}

code() { curl -s -o /tmp/resp.json -w "%{http_code}" "$@"; }
errcode() { python3 -c "import json; d=json.load(open('/tmp/resp.json')); print(d.get('error',{}).get('code','NO_ERROR_SHAPE'))" 2>/dev/null || echo "NOT_JSON"; }

# malformed json
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d '{bad json')
check "malformed json" 400 "$C"

# empty body
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d '{}')
check "empty body signup" 400 "$C"
check "empty body error code" "VALIDATION_ERROR" "$(errcode)"

# missing fields
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d '{"email":"a@b.com"}')
check "missing fields" 400 "$C"

# invalid email format
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d '{"college_code":"DEMO","email":"not-an-email","password":"Student@1234","full_name":"X",\"accept_terms\":true}')
check "invalid email format" 400 "$C"

# wrong types (number instead of string)
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d '{"college_code":"DEMO","email":12345,"password":"Student@1234","full_name":"X",\"accept_terms\":true}')
check "wrong type email" 400 "$C"

# sql injection attempt in email
C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"' OR 1=1 --\",\"password\":\"x\"}")
check "sql injection signin" 400 "$C"

# sql injection in password (valid email, evil password)
C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"dept@demo.edu\",\"password\":\"' OR '1'='1\"}")
check "sql injection password" 401 "$C"

# xss string in full_name (should be accepted as data, stored safely)
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"xss$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"<script>alert(1)</script>\",\"accept_terms\":true}")
check "xss name signup accepted as data" 201 "$C"

# otp wrong length
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"xss$TS@demo.edu\",\"code\":\"123\"}")
check "otp wrong length" 400 "$C"

# otp letters instead of digits
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"xss$TS@demo.edu\",\"code\":\"abcdef\"}")
check "otp letters" 400 "$C"

# otp for unknown email
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"ghost$TS@demo.edu\",\"code\":\"123456\"}")
check "otp unknown email" 400 "$C"
check "otp unknown email code" "INVALID_OTP" "$(errcode)"

# signin empty password
C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":""}')
check "signin empty password" 400 "$C"

# signin no content-type json
C=$(code -X POST $BASE/auth/signin -d 'email=dept@demo.edu&password=Dept@1234')
check "signin form encoded" 400 "$C"

# garbage bearer token
C=$(code $BASE/auth/me -H "Authorization: Bearer not.a.jwt")
check "garbage jwt" 401 "$C"

# bearer with tampered payload
C=$(code $BASE/auth/me -H "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.fake")
check "tampered jwt" 401 "$C"

# authorization header without Bearer word
C=$(code $BASE/auth/me -H "Authorization: abc123")
check "auth header no bearer" 401 "$C"

# refresh with garbage cookie
C=$(code -X POST $BASE/auth/refresh -H "Cookie: refresh_token=garbage123")
check "refresh garbage cookie" 401 "$C"
check "refresh garbage code" "INVALID_REFRESH" "$(errcode)"

# accept invite garbage token
# accept invite garbage token
C=$(code -X POST $BASE/auth/accept-invite -H 'Content-Type: application/json' -d '{"token":"garbage-token","password":"Company@1234","full_name":"X","accept_terms":true}')
check "accept invite garbage token" 400 "$C"
check "accept invite garbage code" "INVALID_INVITE" "$(errcode)"

# invite with invalid role value
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"admin@placepath.local","password":"Admin@1234"}' > /tmp/resp.json
ADMIN=$(python3 -c "import json; print(json.load(open('/tmp/resp.json'))['data']['access_token'])")
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $ADMIN" -H 'Content-Type: application/json' -d '{"email":"x@demo.edu","role":"STUDENT","college_code":"DEMO"}')
check "invite STUDENT role rejected" 400 "$C"

# super admin invite without college_code
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $ADMIN" -H 'Content-Type: application/json' -d '{"email":"x@demo.edu","role":"COMPANY"}')
check "super admin invite no college_code" 400 "$C"

# super admin invite bad college_code
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $ADMIN" -H 'Content-Type: application/json' -d '{"email":"x@demo.edu","role":"COMPANY","college_code":"NOPE"}')
check "super admin invite bad college" 404 "$C"

# wrong http method on route
C=$(code -X DELETE $BASE/auth/signin)
check "wrong method DELETE signin" 404 "$C"

# unknown route
C=$(code $BASE/auth/nonexistent)
check "unknown route" 404 "$C"

# unknown api base
C=$(code http://localhost:4000/api/v1/whatever)
check "unknown api route" 404 "$C"

# huge payload (1MB name)
python3 -c "import json; print(json.dumps({'college_code':'DEMO','email':'big$TS@demo.edu','password':'Student@1234','full_name':'x'*1000000}))" > /tmp/big.json
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d @/tmp/big.json)
check "huge payload rejected" 413 "$C"

# duplicate signup same email while pending (should resend, 201)
C=$(code -X POST $BASE/auth/signup -H 'Content-Type: application/json' -d "{\"college_code\":\"DEMO\",\"email\":\"xss$TS@demo.edu\",\"password\":\"Student@1234\",\"full_name\":\"Again\",\"accept_terms\":true}")
check "duplicate pending signup resends" 201 "$C"

# otp reuse: verify once ok, same code again fails
sleep 1
OTP=$(grep -o "OTP for xss$TS@demo.edu: [0-9]*" /tmp/v2-server.log | tail -1 | grep -o "[0-9]*$")
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"xss$TS@demo.edu\",\"code\":\"$OTP\"}")
check "otp first use ok" 200 "$C"
C=$(code -X POST $BASE/auth/verify-otp -H 'Content-Type: application/json' -d "{\"email\":\"xss$TS@demo.edu\",\"code\":\"$OTP\"}")
check "otp reuse blocked" 400 "$C"

# server still alive after all this
C=$(code http://localhost:4000/health)
check "server alive at end" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
