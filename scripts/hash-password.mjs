import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { createInterface } from 'node:readline/promises'

// 100k is the max pbkdf2 iteration count the workers runtime allows
const ITERATIONS = 100_000

const rl = createInterface({ input: process.stdin, output: process.stdout })
const password = process.argv[2] ?? (await rl.question('password: '))
rl.close()

if (password.length < 12) {
  console.error('use at least 12 characters')
  process.exit(1)
}

const salt = randomBytes(16)
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256')
console.log(`pbkdf2$${ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`)
