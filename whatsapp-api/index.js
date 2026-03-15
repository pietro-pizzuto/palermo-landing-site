require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configurazione dalle variabili d'ambiente
const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v18.0';

// Valida la configurazione
if (!TOKEN || !PHONE_NUMBER_ID) {
    console.error('ERRORE: Assicurati di aver impostato WHATSAPP_TOKEN e WHATSAPP_PHONE_NUMBER_ID nel file .env');
    process.exit(1);
}

// Endpoint delle API di WhatsApp Cloud
const url = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;

// Funzione principale per inviare il messaggio a tutti i contatti
async function sendCampaign() {
    try {
        // Leggi i contatti dal file JSON
        const contactsPath = path.join(__dirname, 'contacts.json');
        if (!fs.existsSync(contactsPath)) {
            console.error(`ERRORE: File contatti non trovato in ${contactsPath}`);
            return;
        }

        const rawData = fs.readFileSync(contactsPath);
        const contacts = JSON.parse(rawData);

        console.log(`Inizio invio a ${contacts.length} contatti...`);

        // Itera su ogni contatto e invia il messaggio
        for (const contact of contacts) {
            console.log(`Invio messaggio a: ${contact.name} (${contact.phone})...`);

            // Il body della richiesta per inviare un messaggio di tipo TEXT
            // NOTA: Se si tratta della prima interazione e non c'è una finestra di 24h aperta, 
            // su WhatsApp Business Cloud API è OBBLIGATORIO usare un "template" approvato.
            // Di seguito c'è un esempio base ("text"). 
            // Se devi usare un template, cambia "type" in "template" ed elimina "text".

            const data = {
                messaging_product: 'whatsapp',
                to: contact.phone,
                type: 'text',
                text: {
                    preview_url: true, // Mostra l'anteprima del link se presente
                    body: `Ciao ${contact.name}! Abbiamo appena pubblicato la nuova pagina della Cattedrale di Palermo: \n\nhttps://tuo-dominio.com/palermo-landing\n\nScoprila e facci sapere cosa ne pensi!`
                }
            };

            /* Esempio per l'uso di un Template (De-commenta se ti serve il template):
            const templateData = {
                messaging_product: 'whatsapp',
                to: contact.phone,
                type: 'template',
                template: {
                    name: 'nome_del_tuo_template_approvato',
                    language: {
                        code: 'it'
                    },
                    /* Se il template ha parametri variabili (es. il nome):
                    components: [
                        {
                            type: 'body',
                            parameters: [
                                { type: 'text', text: contact.name }
                            ]
                        }
                    ]
                }
            };
            */

            try {
                const response = await axios.post(url, data, {
                    headers: {
                        'Authorization': `Bearer ${TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                });

                console.log(`✅ Successo! Messaggio inviato a ${contact.name} (Message ID: ${response.data.messages[0].id})`);
            } catch (error) {
                console.error(`❌ Errore nell'invio a ${contact.name} (${contact.phone}):`);
                if (error.response) {
                    console.error(JSON.stringify(error.response.data, null, 2));
                } else {
                    console.error(error.message);
                }
            }

            // Aspetta un pochino tra un messaggio e l'altro per evitare rate-limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        console.log('🎉 Campagna terminata!');

    } catch (error) {
        console.error('Si è verificato un errore inaspettato:', error);
    }
}

// Avvia lo script
sendCampaign();
