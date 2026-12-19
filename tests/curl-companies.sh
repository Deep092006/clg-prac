#!/bin/bash
# curl proof: companies + invite link (P2.1)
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

# dept signin
curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")

# create company
C=$(code -X POST $BASE/dept/companies -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"name\":\"CurlCo $TS\",\"sector\":\"IT\"}")
check "create company" 201 "$C"
CID=$(field "d['data']['id']")

# duplicate
C=$(code -X POST $BASE/dept/companies -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"name\":\"CurlCo $TS\"}")
check "duplicate company" 409 "$C"

# list
C=$(code $BASE/dept/companies -H "Authorization: Bearer $DEPT"); check "list companies" 200 "$C"

# invite without company -> 400
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"email\":\"noco$TS@company.example\",\"role\":\"COMPANY\"}")
check "invite without company" 400 "$C"

# invite with company
C=$(code -X POST $BASE/auth/invitations -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"email\":\"hr$TS@company.example\",\"role\":\"COMPANY\",\"company_id\":\"$CID\"}")
check "invite with company" 201 "$C"

# accept invite -> me shows company_id
sleep 1
TOKEN=$(grep -o "Invite for hr$TS@company.example: /accept-invite?token=[a-f0-9]*" /tmp/v2-server.log | tail -1 | grep -o "token=[a-f0-9]*" | cut -d= -f2)
C=$(code -X POST $BASE/auth/accept-invite -H 'Content-Type: application/json' -d "{\"token\":\"$TOKEN\",\"password\":\"Company@1234\",\"full_name\":\"Curl HR\",\"accept_terms\":true}")
check "accept invite" 200 "$C"
GOTCID=$(field "d['data']['user']['company_id']"); check "user linked to company" "$CID" "$GOTCID"

# bad uuid patch
C=$(code -X PATCH $BASE/dept/companies/not-a-uuid -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"sector":"X"}')
check "bad uuid patch" 404 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
