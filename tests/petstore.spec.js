import { test, expect } from '@playwright/test';

// Dados do cenário. Os IDs foram mantidos alinhados ao exercício feito no Postman.
const PET_ID = 987654321;
const USER_ID = 987654321;
const ORDER_ID = 10;

const pet = {
  id: PET_ID,
  category: {
    id: 1,
    name: 'Gatos'
  },
  name: 'Bichento',
  photoUrls: ['https://example.com/bichento.jpg'],
  tags: [
    {
      id: 1,
      name: 'Gato'
    }
  ],
  status: 'available'
};

const user = {
  id: USER_ID,
  username: 'hermione.granger',
  firstName: 'Hermione',
  lastName: 'Granger',
  email: 'hermione.granger@example.com',
  password: 'Hermione123!Teste',
  phone: '88999999999',
  userStatus: 1
};

// A API PetStore limita IDs de consulta de ordem a valores entre 1 e 10.
// Mantemos o ID 10, que foi usado e consultado com sucesso na execução do Postman.
let createdOrderId = ORDER_ID;

test.describe('PetStore API - fluxo de venda do Bichento', () => {
  test('4.1 - Cadastrar o gato Bichento', async ({ request }) => {
    const response = await test.step('Enviar POST /pet com os dados do Bichento', async () => {
      return request.post('pet', { data: pet });
    });

    expect(response.status()).toBe(200);

    const responseBody = await response.json();
    expect(responseBody.id).toBe(PET_ID);
    expect(responseBody.name).toBe('Bichento');
    expect(responseBody.status).toBe('available');

    console.log('4.1 - Resposta do cadastro do Bichento:', JSON.stringify(responseBody, null, 2));
  });

  test('4.2 - Cadastrar a usuária Hermione Granger', async ({ request }) => {
    const response = await test.step('Enviar POST /user com os dados da Hermione', async () => {
      return request.post('user', { data: user });
    });

    expect(response.status()).toBe(200);

    const responseBody = await response.json();
    expect(responseBody.code).toBe(200);
    expect(String(responseBody.message)).toBe(String(USER_ID));

    console.log('4.2 - Resposta do cadastro da Hermione:', JSON.stringify(responseBody, null, 2));
  });

  test('4.3 - Registrar a venda do Bichento para Hermione Granger', async ({ request }) => {
    const orderPayload = {
      id: ORDER_ID,
      petId: PET_ID,
      quantity: 1,
      shipDate: new Date().toISOString(),
      status: 'placed',
      complete: false
    };

    const response = await test.step('Enviar POST /store/order para registrar a ordem do Bichento', async () => {
      return request.post('store/order', { data: orderPayload });
    });

    expect(response.status()).toBe(200);

    const responseBody = await response.json();
    expect(responseBody.id).toBe(ORDER_ID);
    expect(responseBody.petId).toBe(PET_ID);
    expect(responseBody.quantity).toBe(1);
    expect(responseBody.status).toBe('placed');

    createdOrderId = responseBody.id;

    // Observação do contrato: Order não possui username/userId.
    // A API vincula a ordem ao petId, mas não registra tecnicamente a compradora.
    console.log('4.3 - Resposta da criação da ordem:', JSON.stringify(responseBody, null, 2));
    console.log('4.3 - Hermione foi cadastrada no item 4.2; o schema Order não possui campo para vincular o usuário.');
  });

  test('4.4 - Consultar o status do Bichento após a venda', async ({ request }) => {
    const response = await test.step('Enviar GET /pet/{petId} para consultar o animal', async () => {
      return request.get(`pet/${PET_ID}`);
    });

    expect(response.status()).toBe(200);

    const responseBody = await response.json();
    expect(responseBody.id).toBe(PET_ID);
    expect(responseBody.name).toBe('Bichento');
    expect(['available', 'pending', 'sold']).toContain(responseBody.status);

    console.log('4.4 - Status retornado para Bichento após a ordem:', responseBody.status);

    // Regra de negócio avaliada no exercício: após a venda, esperava-se status "sold".
    // A execução via Postman retornou "available". Mantemos essa asserção explícita
    // para que o Playwright evidencie a divergência, em vez de alterar o dado manualmente.
    expect(responseBody.status).toBe('sold');
  });

  test('4.5 - Consultar a ordem de venda do Bichento', async ({ request }) => {
    const response = await test.step('Enviar GET /store/order/{orderId} para consultar a ordem', async () => {
      return request.get(`store/order/${createdOrderId}`);
    });

    expect(response.status()).toBe(200);

    const responseBody = await response.json();
    expect(responseBody.id).toBe(createdOrderId);
    expect(responseBody.petId).toBe(PET_ID);
    expect(responseBody.quantity).toBe(1);
    expect(responseBody.status).toBe('placed');
    expect(responseBody.complete).toBe(false);

    console.log('4.5 - Resposta da consulta da ordem:', JSON.stringify(responseBody, null, 2));
  });
});
