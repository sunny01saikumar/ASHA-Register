$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$bin='C:\Program Files\PostgreSQL\18\bin'
$cluster=Join-Path $PSScriptRoot 'cluster'
$port=55487
function Assert-PostgresSuccess { if($LASTEXITCODE -ne 0){throw 'PostgreSQL command failed'} }
if(!(Test-Path admin.protected)){
 if(Test-Path $cluster){throw 'Use existing admin credentials'}
 $random=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($random)
 $secret=ConvertTo-SecureString ([Convert]::ToBase64String($random)) -AsPlainText -Force
 ConvertFrom-SecureString $secret | Set-Content admin.protected
}
$secret=Get-Content admin.protected | ConvertTo-SecureString
$env:PGPASSWORD=[Net.NetworkCredential]::new('', $secret).Password
try{
 if(!(Test-Path "$cluster\PG_VERSION")){
  $passFile=[IO.Path]::GetTempFileName()
 try{
 [IO.File]::WriteAllText($passFile,$env:PGPASSWORD,[Text.Encoding]::ASCII)
 & "$bin\initdb.exe" -D $cluster -U asha_admin "--pwfile=$passFile" --auth=scram-sha-256 --encoding=UTF8 --locale=C
 }finally{Remove-Item -LiteralPath $passFile}
Assert-PostgresSuccess
 }
 & "$bin\pg_ctl.exe" -D $cluster -l "$PSScriptRoot\local.log" -o "-h 127.0.0.1 -p $port" -w start
 Assert-PostgresSuccess
 try{
 $conn=@('-X','-h','127.0.0.1','-U','asha_admin','-p',"$port",'-v','ON_ERROR_STOP=1')
 $exists=& "$bin\psql.exe" @conn -d postgres -Atc "SELECT 1 FROM pg_database WHERE datname='asha_register'"
 Assert-PostgresSuccess
 if(!$exists){
 & "$bin\psql.exe" @conn -d postgres -c 'CREATE DATABASE asha_register'
 Assert-PostgresSuccess
 }
 $ready=& "$bin\psql.exe" @conn -d asha_register -Atc "SELECT 1 FROM pg_namespace WHERE nspname='asha'"
 Assert-PostgresSuccess
 if(!$ready){
 & "$bin\psql.exe" @conn -d asha_register -f schema.sql
 Assert-PostgresSuccess
 }
 if(Test-Path verify.sql){
 & "$bin\psql.exe" @conn -d asha_register -f verify.sql
 Assert-PostgresSuccess
 }
 }finally{ & "$bin\pg_ctl.exe" -D $cluster -m fast -w stop }
}finally{$env:PGPASSWORD=$null}

